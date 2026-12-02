import type { ContactRequest } from '../../shared/contact.schema';
import { TIMEOUT_MS, UpstreamError } from './upstream-error';

const RESEND_EMAILS = 'https://api.resend.com/emails';

export interface EmailConfig {
  apiKey: string;
  from: string;
  to: string;
}

/** `[Portfólio] Nome — Empresa`; sem empresa, `[Portfólio] Nome` (SPEC §6). */
export function buildSubject(name: string, company: string): string {
  return company ? `[Portfólio] ${name} — ${company}` : `[Portfólio] ${name}`;
}

/** Corpo em texto puro: nada é interpretado como HTML. */
export function buildBody(input: ContactRequest): string {
  const lines = [`Nome: ${input.name}`, `E-mail: ${input.email}`];
  if (input.company) lines.push(`Empresa: ${input.company}`);
  return `${lines.join('\n')}\n\n${input.message}`;
}

/** Um e-mail para o Felipe, com "Responder" indo ao visitante. Qualquer falha → UpstreamError. */
export async function sendContactEmail(
  input: ContactRequest,
  cfg: EmailConfig,
  fetchFn: typeof fetch = fetch,
): Promise<{ id: string }> {
  try {
    const response = await fetchFn(RESEND_EMAILS, {
      method: 'POST',
      headers: { Authorization: `Bearer ${cfg.apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: cfg.from,
        to: [cfg.to],
        reply_to: input.email,
        subject: buildSubject(input.name, input.company),
        text: buildBody(input),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`Resend respondeu ${response.status}`);
    const data = (await response.json()) as { id?: unknown };
    if (typeof data.id !== 'string' || !data.id) throw new Error('Resend respondeu sem id');
    return { id: data.id };
  } catch (error) {
    throw new UpstreamError('resend', error);
  }
}
