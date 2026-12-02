import {
  contactRequestSchema,
  fieldErrors,
  type ContactRequest,
} from '../../shared/contact.schema';
import { TURNSTILE_HOSTNAME, type ContactEnv } from './env';
import { isJson, json, readJsonBody } from './http';
import type { LogEntry } from './log';
import type { Limiter } from './rate-limit';
import type { EmailConfig } from './send-email';
import type { TurnstileResult } from './turnstile';
import { UpstreamError } from './upstream-error';

export interface ContactDeps {
  env: ContactEnv;
  clientIp(request: Request): string | undefined;
  verifyTurnstile(input: { token: string; ip?: string; secret: string }): Promise<TurnstileResult>;
  /** Criado só quando a requisição chega ao limite: honeypot e 400 não abrem conexão com o Upstash. */
  limiter(): Limiter;
  sendEmail(input: ContactRequest, cfg: EmailConfig): Promise<{ id: string }>;
  log(entry: LogEntry): void;
}

const BAD_REQUEST = { ok: false, error: 'bad_request' } as const;

/**
 * POST /api/contact, na ordem da SPEC §6: método → tipo → tamanho → zod → honeypot → Turnstile →
 * limite → EMAIL_ENABLED → Resend. Qualquer falha inesperada vira 502 sem detalhes.
 */
export function createContactHandler(deps: ContactDeps): (request: Request) => Promise<Response> {
  const { env, log } = deps;
  const reply = (entry: LogEntry, body: unknown, headers?: Record<string, string>) => {
    log(entry);
    return json(entry.status, body, headers);
  };
  const failed = (stage?: UpstreamError['stage']) =>
    reply(
      stage
        ? { result: 'send_failed', status: 502, stage }
        : { result: 'send_failed', status: 502 },
      { ok: false, error: 'send_failed' },
    );

  return async (request) => {
    try {
      if (request.method !== 'POST') {
        return reply({ result: 'bad_request', status: 405 }, BAD_REQUEST, { Allow: 'POST' });
      }
      if (!isJson(request)) return reply({ result: 'bad_request', status: 415 }, BAD_REQUEST);
      const body = await readJsonBody(request);
      if (!body.ok) return reply({ result: 'bad_request', status: body.status }, BAD_REQUEST);

      const parsed = contactRequestSchema.safeParse(body.value);
      if (!parsed.success) {
        return reply(
          { result: 'invalid', status: 400 },
          { ok: false, errors: fieldErrors(parsed.error.issues) },
        );
      }
      const input = parsed.data;
      if (input.website) return reply({ result: 'honeypot', status: 202 }, { ok: true });

      const configured =
        env.turnstileSecret &&
        env.upstashUrl &&
        env.upstashToken &&
        (!env.emailEnabled || (env.resendApiKey && env.contactFrom && env.contactTo));
      if (!configured) return failed('config');

      const ip = deps.clientIp(request);
      const captcha = await deps.verifyTurnstile({
        token: input.turnstileToken,
        ip,
        secret: env.turnstileSecret!,
      });
      if (!captcha.success || (env.emailEnabled && captcha.hostname !== TURNSTILE_HOSTNAME)) {
        return reply({ result: 'captcha', status: 403 }, { ok: false, error: 'captcha' });
      }

      const limit = await deps.limiter().check(ip);
      if (!limit.ok) {
        return reply(
          { result: 'rate_limited', status: 429 },
          { ok: false, error: 'rate_limited' },
          { 'Retry-After': String(limit.retryAfterSeconds) },
        );
      }

      if (!env.emailEnabled) return reply({ result: 'disabled', status: 202 }, { ok: true });

      const { id } = await deps.sendEmail(input, {
        apiKey: env.resendApiKey!,
        from: env.contactFrom!,
        to: env.contactTo!,
      });
      return reply({ result: 'sent', status: 202, resendId: id }, { ok: true });
    } catch (error) {
      return failed(error instanceof UpstreamError ? error.stage : undefined);
    }
  };
}
