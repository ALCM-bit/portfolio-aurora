import { describe, expect, it, vi } from 'vitest';
import { verifyTurnstile } from './turnstile';
import { rejectionOf } from './test-utils';
import { UpstreamError } from './upstream-error';

const SITEVERIFY = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** `fetch` falso que responde com `body` (JSON) e `status`. */
function fakeFetch(body: unknown, status = 200) {
  return vi.fn<typeof fetch>(
    async () => new Response(JSON.stringify(body), { status }) as Response,
  );
}

describe('verifyTurnstile', () => {
  it('manda o segredo, o token e o IP para o siteverify, com timeout', async () => {
    const fetchFn = fakeFetch({ success: true, hostname: 'felipemagalhaes.dev' });
    await verifyTurnstile({ token: 'tok', ip: '203.0.113.7', secret: 's3cr3t' }, fetchFn);

    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url).toBe(SITEVERIFY);
    expect(init?.method).toBe('POST');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    const body = new URLSearchParams(String(init?.body));
    expect(Object.fromEntries(body)).toEqual({
      secret: 's3cr3t',
      response: 'tok',
      remoteip: '203.0.113.7',
    });
  });

  it('sem IP, não manda remoteip', async () => {
    const fetchFn = fakeFetch({ success: true });
    await verifyTurnstile({ token: 'tok', secret: 's' }, fetchFn);
    const body = new URLSearchParams(String(fetchFn.mock.calls[0]![1]?.body));
    expect(body.has('remoteip')).toBe(false);
  });

  it('devolve success e hostname da resposta', async () => {
    expect(
      await verifyTurnstile(
        { token: 't', secret: 's' },
        fakeFetch({ success: true, hostname: 'felipemagalhaes.dev' }),
      ),
    ).toEqual({ success: true, hostname: 'felipemagalhaes.dev' });
    expect(
      await verifyTurnstile(
        { token: 't', secret: 's' },
        fakeFetch({ success: false, 'error-codes': ['invalid-input-response'] }),
      ),
    ).toEqual({ success: false, hostname: undefined });
  });

  const failures: Record<string, typeof fetch> = {
    'status 500': fakeFetch({ success: true }, 500),
    'corpo que não é JSON': vi.fn(async () => new Response('<html>')),
    'fetch rejeitado (rede ou timeout)': vi.fn(async () => {
      throw new DOMException('tempo esgotado', 'TimeoutError');
    }),
  };
  for (const [when, fetchFn] of Object.entries(failures)) {
    it(`${when} → UpstreamError na etapa turnstile`, async () => {
      const error = (await rejectionOf(
        verifyTurnstile({ token: 't', secret: 's' }, fetchFn),
      )) as UpstreamError;
      expect(error).toBeInstanceOf(UpstreamError);
      expect(error.stage).toBe('turnstile');
    });
  }
});
