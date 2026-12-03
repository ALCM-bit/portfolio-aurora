import { createHash } from 'node:crypto';
import { describe, expect, it, vi } from 'vitest';
import {
  createLimiter,
  ipKey,
  secondsUntilMidnightSaoPaulo,
  type LimiterBackend,
} from './rate-limit';
import { rejectionOf } from './test-utils';
import { UpstreamError } from './upstream-error';

const NOW = new Date('2026-12-02T15:00:00Z');

/** Backend em memória: janela simples de 3 por identificador e contador por chave. */
function memoryBackend() {
  const hits = new Map<string, number>();
  const counters = new Map<string, number>();
  const backend: LimiterBackend = {
    limitIp: vi.fn(async (id: string) => {
      const n = (hits.get(id) ?? 0) + 1;
      hits.set(id, n);
      return { success: n <= 3, reset: NOW.getTime() + 90_500 };
    }),
    incrDay: vi.fn(async (key: string) => {
      const n = (counters.get(key) ?? 0) + 1;
      counters.set(key, n);
      return n;
    }),
  };
  return { backend, hits, counters };
}

const limiterWith = (backend: LimiterBackend, dailyCap = 50) =>
  createLimiter({ prefix: 'contact:test', dailyCap, now: () => NOW }, backend);

describe('ipKey', () => {
  it('é o SHA-256 do IP, nunca o IP', () => {
    expect(ipKey('203.0.113.7')).toBe(createHash('sha256').update('203.0.113.7').digest('hex'));
    expect(ipKey('203.0.113.7')).not.toContain('203.0.113.7');
  });

  it('sem IP, usa "unknown"', () => {
    expect(ipKey(undefined)).toBe('unknown');
  });
});

describe('secondsUntilMidnightSaoPaulo', () => {
  it('conta até a meia-noite de São Paulo (UTC−3)', () => {
    expect(secondsUntilMidnightSaoPaulo(new Date('2026-12-02T02:59:00Z'))).toBe(60);
    expect(secondsUntilMidnightSaoPaulo(new Date('2026-12-02T03:00:00Z'))).toBe(86_400);
  });
});

describe('createLimiter', () => {
  it('o 4º envio do mesmo IP é barrado, com Retry-After até o fim da janela', async () => {
    const { backend } = memoryBackend();
    const limiter = limiterWith(backend);
    for (let i = 0; i < 3; i++) expect(await limiter.check('203.0.113.7')).toEqual({ ok: true });
    expect(await limiter.check('203.0.113.7')).toEqual({ ok: false, retryAfterSeconds: 91 });
    expect(await limiter.check('198.51.100.1')).toEqual({ ok: true });
  });

  it('a chave do limite por IP leva o hash, não o IP', async () => {
    const { backend, hits } = memoryBackend();
    await limiterWith(backend).check('203.0.113.7');
    expect([...hits.keys()]).toEqual([ipKey('203.0.113.7')]);
  });

  it('a 51ª tentativa do dia é barrada até a meia-noite de São Paulo', async () => {
    const { backend } = memoryBackend();
    const limiter = limiterWith(backend);
    for (let i = 0; i < 50; i++) expect(await limiter.check(`10.0.0.${i}`)).toEqual({ ok: true });
    expect(await limiter.check('10.0.1.1')).toEqual({
      ok: false,
      retryAfterSeconds: secondsUntilMidnightSaoPaulo(NOW),
    });
  });

  it('IP barrado pelo limite por IP não gasta o teto do dia', async () => {
    const { backend, counters } = memoryBackend();
    const limiter = limiterWith(backend);
    for (let i = 0; i < 5; i++) await limiter.check('203.0.113.7');
    expect([...counters.values()]).toEqual([3]);
  });

  it('a chave do teto é o dia de São Paulo, com o prefixo do ambiente', async () => {
    const { backend } = memoryBackend();
    const limiter = createLimiter(
      { prefix: 'contact:production', now: () => new Date('2026-12-03T02:30:00Z') },
      backend,
    );
    await limiter.check('203.0.113.7');
    expect(backend.incrDay).toHaveBeenCalledWith('contact:production:day:2026-12-02');
  });

  it('o teto padrão é 50', async () => {
    const { backend } = memoryBackend();
    const limiter = createLimiter({ prefix: 'p', now: () => NOW }, backend);
    for (let i = 0; i < 50; i++) await limiter.check(`10.0.0.${i}`);
    expect((await limiter.check('10.0.1.1')).ok).toBe(false);
  });

  const failures: Record<string, Partial<LimiterBackend>> = {
    'o limite por IP rejeita': { limitIp: async () => Promise.reject(new Error('rede')) },
    'o limite por IP responde por timeout (o Ratelimit libera nesse caso)': {
      limitIp: async () => ({ success: true, reset: 0, reason: 'timeout' }),
    },
    'o contador do dia rejeita': { incrDay: async () => Promise.reject(new Error('rede')) },
  };
  for (const [when, override] of Object.entries(failures)) {
    it(`quando ${when}, falha fechada: UpstreamError na etapa ratelimit`, async () => {
      const { backend } = memoryBackend();
      const error = await rejectionOf(limiterWith({ ...backend, ...override }).check('1.1.1.1'));
      expect(error).toBeInstanceOf(UpstreamError);
      expect((error as UpstreamError).stage).toBe('ratelimit');
    });
  }
});
