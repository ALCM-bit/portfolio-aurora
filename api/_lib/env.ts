/** Configuração da função, lida das variáveis de ambiente da Vercel (SPEC §10). */
export interface ContactEnv {
  /** Só `EMAIL_ENABLED=true` (produção) chama a Resend; fora disso, 202 sem enviar. */
  emailEnabled: boolean;
  /** `VERCEL_ENV` (production, preview) ou `development`: separa as chaves do Upstash por ambiente. */
  deployment: string;
  turnstileSecret?: string;
  upstashUrl?: string;
  upstashToken?: string;
  resendApiKey?: string;
  contactFrom?: string;
  contactTo?: string;
}

/** Domínio que o siteverify do Turnstile tem de devolver quando o envio está ligado. */
export const TURNSTILE_HOSTNAME = 'felipemagalhaes.dev';

export function readEnv(source: Record<string, string | undefined> = process.env): ContactEnv {
  const value = (name: string) => source[name]?.trim() || undefined;
  return {
    emailEnabled: source['EMAIL_ENABLED'] === 'true',
    deployment: value('VERCEL_ENV') ?? 'development',
    turnstileSecret: value('TURNSTILE_SECRET_KEY'),
    upstashUrl: value('UPSTASH_REDIS_REST_URL'),
    upstashToken: value('UPSTASH_REDIS_REST_TOKEN'),
    resendApiKey: value('RESEND_API_KEY'),
    contactFrom: value('CONTACT_FROM'),
    contactTo: value('CONTACT_TO'),
  };
}
