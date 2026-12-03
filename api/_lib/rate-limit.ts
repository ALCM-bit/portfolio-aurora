import { createHash } from 'node:crypto';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { TIMEOUT_MS, UpstreamError } from './upstream-error';

/** Teto global por dia: metade da cota grátis da Resend (100/dia). */
export const DAILY_CAP = 50;
/** O contador do dia vive dois dias e some sozinho. */
const DAY_TTL_SECONDS = 2 * 24 * 60 * 60;
/** São Paulo está em UTC−3 fixo desde 2019 (sem horário de verão). */
const SAO_PAULO_OFFSET_MS = -3 * 60 * 60 * 1000;

export type LimitResult = { ok: true } | { ok: false; retryAfterSeconds: number };

export interface Limiter {
  check(ip: string | undefined): Promise<LimitResult>;
}

/** O que o limitador precisa do Upstash; nos testes, um falso em memória. */
export interface LimiterBackend {
  /** Janela deslizante por identificador; `reason: 'timeout'` quando o Upstash não respondeu. */
  limitIp(id: string): Promise<{ success: boolean; reset: number; reason?: string }>;
  /** Incrementa o contador do dia e devolve o valor novo. */
  incrDay(key: string): Promise<number>;
}

/** Chave do IP no Redis: o SHA-256, para o IP em claro nunca ser guardado. */
export function ipKey(ip: string | undefined): string {
  return ip ? createHash('sha256').update(ip).digest('hex') : 'unknown';
}

/** Dia corrente em São Paulo, AAAA-MM-DD. */
function saoPauloDay(now: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(now);
}

export function secondsUntilMidnightSaoPaulo(now: Date): number {
  const local = now.getTime() + SAO_PAULO_OFFSET_MS;
  const day = 24 * 60 * 60 * 1000;
  return Math.ceil((day - (((local % day) + day) % day)) / 1000);
}

/**
 * Limite por IP (3 em 10 min) e depois o teto do dia (`dailyCap`). Um IP já barrado não gasta o teto.
 * Qualquer falha do Upstash, inclusive o timeout que o Ratelimit deixaria passar, vira UpstreamError:
 * sem limite conferido, nada é enviado.
 */
export function createLimiter(
  cfg: { prefix: string; dailyCap?: number; now?: () => Date },
  backend: LimiterBackend,
): Limiter {
  const dailyCap = cfg.dailyCap ?? DAILY_CAP;
  const now = cfg.now ?? (() => new Date());
  return {
    async check(ip) {
      try {
        const current = now();
        const perIp = await backend.limitIp(ipKey(ip));
        if (perIp.reason === 'timeout') throw new Error('Upstash não respondeu a tempo');
        if (!perIp.success) {
          const seconds = Math.ceil((perIp.reset - current.getTime()) / 1000);
          return { ok: false, retryAfterSeconds: Math.max(1, seconds) };
        }
        const count = await backend.incrDay(`${cfg.prefix}:day:${saoPauloDay(current)}`);
        if (count > dailyCap) {
          return { ok: false, retryAfterSeconds: secondsUntilMidnightSaoPaulo(current) };
        }
        return { ok: true };
      } catch (error) {
        throw new UpstreamError('ratelimit', error);
      }
    },
  };
}

/**
 * Backend real: Upstash Redis com timeout em cada chamada e sem novas tentativas, para a requisição
 * inteira (4 chamadas externas de até 5 s) caber no maxDuration do vercel.json.
 */
export function upstashBackend(cfg: {
  url: string;
  token: string;
  prefix: string;
}): LimiterBackend {
  const redis = new Redis({
    url: cfg.url,
    token: cfg.token,
    signal: () => AbortSignal.timeout(TIMEOUT_MS),
    retry: false,
  });
  const ratelimit = new Ratelimit({
    redis,
    limiter: Ratelimit.slidingWindow(3, '10 m'),
    prefix: `${cfg.prefix}:ip`,
    timeout: TIMEOUT_MS,
    analytics: false,
  });
  return {
    limitIp: (id) => ratelimit.limit(id),
    async incrDay(key) {
      const [count] = await redis
        .pipeline()
        .incr(key)
        .expire(key, DAY_TTL_SECONDS)
        .exec<[number, number]>();
      return count;
    },
  };
}
