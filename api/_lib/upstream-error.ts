/** Etapa da função que falhou ao falar com um serviço externo (ou que estava sem configuração). */
export type UpstreamStage = 'turnstile' | 'ratelimit' | 'resend' | 'config';

/**
 * Falha de um serviço externo. A função responde 502 `send_failed` e loga só a etapa:
 * a mensagem nunca leva chave, IP nem dado do visitante.
 */
export class UpstreamError extends Error {
  constructor(
    readonly stage: UpstreamStage,
    cause?: unknown,
  ) {
    super(`falha na etapa ${stage}`, { cause });
    this.name = 'UpstreamError';
  }
}

/** Tempo máximo de cada chamada externa (Turnstile, Upstash, Resend). */
export const TIMEOUT_MS = 5000;
