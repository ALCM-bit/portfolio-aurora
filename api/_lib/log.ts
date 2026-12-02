import type { UpstreamStage } from './upstream-error';

export type LogResult =
  | 'sent'
  | 'honeypot'
  | 'invalid'
  | 'captcha'
  | 'rate_limited'
  | 'send_failed'
  | 'disabled'
  | 'bad_request';

/** Só o resultado, o status, a etapa que falhou e o id da Resend: nenhum dado do visitante. */
export interface LogEntry {
  result: LogResult;
  status: number;
  stage?: UpstreamStage;
  resendId?: string;
}

/** Uma linha JSON por requisição, nos logs da função na Vercel. */
export function logContact(entry: LogEntry): void {
  console.log(JSON.stringify({ event: 'contact', ...entry }));
}
