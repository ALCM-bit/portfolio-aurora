import { describe, expect, it } from 'vitest';
import { readEnv } from './env';

describe('readEnv', () => {
  it('só "true" liga o envio', () => {
    expect(readEnv({ EMAIL_ENABLED: 'true' }).emailEnabled).toBe(true);
    for (const value of ['TRUE', '1', 'yes', '', undefined]) {
      expect(readEnv({ EMAIL_ENABLED: value }).emailEnabled).toBe(false);
    }
  });

  it('o ambiente vem de VERCEL_ENV; fora da Vercel, development', () => {
    expect(readEnv({ VERCEL_ENV: 'preview' }).deployment).toBe('preview');
    expect(readEnv({}).deployment).toBe('development');
  });

  it('variável vazia ou só com espaços conta como ausente', () => {
    expect(readEnv({ RESEND_API_KEY: '  ' }).resendApiKey).toBeUndefined();
    expect(readEnv({ CONTACT_TO: ' felipe@x.dev ' }).contactTo).toBe('felipe@x.dev');
  });
});
