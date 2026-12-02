import { sendContact } from './contact-api';

const body = {
  name: 'Ana',
  email: 'ana@example.com',
  company: '',
  message: 'Olá, Felipe! Tudo bem?',
  website: '',
  turnstileToken: 'tok',
};

const respond = (status: number, payload: unknown, raw = false) =>
  vi.fn<typeof fetch>(
    async () =>
      new Response(raw ? String(payload) : JSON.stringify(payload), {
        status,
        headers: { 'content-type': raw ? 'text/html' : 'application/json' },
      }),
  );

describe('sendContact', () => {
  it('faz POST em /api/contact com o corpo em JSON e timeout', async () => {
    const fetchFn = respond(202, { ok: true });
    await sendContact(body, fetchFn);
    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url).toBe('/api/contact');
    expect(init?.method).toBe('POST');
    expect(new Headers(init?.headers).get('content-type')).toBe('application/json');
    expect(JSON.parse(String(init?.body))).toEqual(body);
    expect(init?.signal).toBeInstanceOf(AbortSignal);
  });

  it('202 → sent', async () => {
    expect(await sendContact(body, respond(202, { ok: true }))).toEqual({ kind: 'sent' });
  });

  it('400 com erros de campo → invalid, só com os campos do formulário', async () => {
    const result = await sendContact(
      body,
      respond(400, { ok: false, errors: { email: 'invalid', turnstileToken: 'required' } }),
    );
    expect(result).toEqual({ kind: 'invalid', errors: { email: 'invalid' } });
  });

  it('400 só com erro no token do Turnstile → failed (a pessoa não tem o que corrigir)', async () => {
    expect(
      await sendContact(body, respond(400, { ok: false, errors: { turnstileToken: 'required' } })),
    ).toEqual({ kind: 'failed' });
  });

  it('400 com chave de erro desconhecida → failed', async () => {
    expect(
      await sendContact(body, respond(400, { ok: false, errors: { email: 'outra_coisa' } })),
    ).toEqual({ kind: 'failed' });
  });

  it('429 → rate_limited', async () => {
    expect(await sendContact(body, respond(429, { ok: false, error: 'rate_limited' }))).toEqual({
      kind: 'rate_limited',
    });
  });

  const failures: Record<string, typeof fetch> = {
    '403 captcha': respond(403, { ok: false, error: 'captcha' }),
    '502 send_failed': respond(502, { ok: false, error: 'send_failed' }),
    '504 da Vercel em HTML': respond(504, '<html>Gateway Timeout</html>', true),
    '202 com corpo que não é JSON': respond(202, 'ok', true),
    'fetch rejeitado (offline ou timeout)': vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    }),
  };
  for (const [when, fetchFn] of Object.entries(failures)) {
    it(`${when} → failed`, async () => {
      expect(await sendContact(body, fetchFn)).toEqual({ kind: 'failed' });
    });
  }
});
