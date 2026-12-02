import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ContactEnv } from './env';
import { createContactHandler, type ContactDeps } from './handler';
import type { LogEntry } from './log';
import type { Limiter } from './rate-limit';
import { UpstreamError } from './upstream-error';

const IP = '203.0.113.7';
const valid = {
  name: 'Ana Souza',
  email: 'ana.souza@example.com',
  company: 'Acme Ltda',
  message: 'Olá, Felipe! Quero conversar sobre um projeto.',
  turnstileToken: 'token-secreto-do-widget',
};
/** Tudo que não pode aparecer no log. */
const PERSONAL = [valid.name, valid.email, valid.company, valid.message, valid.turnstileToken, IP];

const prodEnv: ContactEnv = {
  emailEnabled: true,
  deployment: 'production',
  turnstileSecret: 'turnstile-secret',
  upstashUrl: 'https://upstash.example',
  upstashToken: 'upstash-token',
  resendApiKey: 're_chave_falsa_123456',
  contactFrom: 'Portfólio <contato@send.felipemagalhaes.dev>',
  contactTo: 'felipe@felipemagalhaes.dev',
};

let deps: ContactDeps & {
  verifyTurnstile: ReturnType<typeof vi.fn>;
  sendEmail: ReturnType<typeof vi.fn>;
  log: ReturnType<typeof vi.fn>;
  check: ReturnType<typeof vi.fn>;
};

beforeEach(() => {
  const check = vi.fn<Limiter['check']>(async () => ({ ok: true }));
  deps = {
    env: { ...prodEnv },
    clientIp: () => IP,
    verifyTurnstile: vi.fn(async () => ({ success: true, hostname: 'felipemagalhaes.dev' })),
    limiter: () => ({ check }),
    check,
    sendEmail: vi.fn(async () => ({ id: 'resend-id-1' })),
    log: vi.fn<(entry: LogEntry) => void>(),
  };
});

function post(body: unknown, init: RequestInit = {}) {
  return new Request('https://felipemagalhaes.dev/api/contact', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
    ...init,
  });
}

async function call(request: Request) {
  const response = await createContactHandler(deps)(request);
  return { response, body: await response.json() };
}

const loggedOnce = () => {
  expect(deps.log).toHaveBeenCalledTimes(1);
  return deps.log.mock.calls[0]![0] as LogEntry;
};

describe('o que a função aceita', () => {
  it('método diferente de POST → 405 com Allow', async () => {
    const { response, body } = await call(new Request('https://x/api/contact', { method: 'GET' }));
    expect(response.status).toBe(405);
    expect(response.headers.get('allow')).toBe('POST');
    expect(body).toEqual({ ok: false, error: 'bad_request' });
    expect(loggedOnce()).toEqual({ result: 'bad_request', status: 405 });
  });

  it('Content-Type diferente de JSON → 415', async () => {
    const { response, body } = await call(
      post(valid, { headers: { 'content-type': 'text/plain' } }),
    );
    expect(response.status).toBe(415);
    expect(body).toEqual({ ok: false, error: 'bad_request' });
  });

  it('JSON com charset é aceito', async () => {
    const { response } = await call(
      post(valid, { headers: { 'content-type': 'application/json; charset=utf-8' } }),
    );
    expect(response.status).toBe(202);
  });

  it('corpo acima de 10 KB → 413, mesmo sem Content-Length', async () => {
    const { response, body } = await call(post({ ...valid, message: 'a'.repeat(10_241) }));
    expect(response.status).toBe(413);
    expect(body).toEqual({ ok: false, error: 'bad_request' });
  });

  it('o maior corpo válido (todos os campos no máximo, 3 bytes por caractere) cabe em 10 KB', async () => {
    const big = {
      name: '€'.repeat(80),
      email: 'a'.repeat(64) + '@' + 'b'.repeat(60) + '.com',
      company: '€'.repeat(80),
      message: '€'.repeat(2000),
      turnstileToken: 't'.repeat(2048),
    };
    const { response } = await call(post(big));
    expect(response.status).toBe(202);
  });

  it('JSON malformado → 400 bad_request', async () => {
    const { response, body } = await call(post('{'));
    expect(response.status).toBe(400);
    expect(body).toEqual({ ok: false, error: 'bad_request' });
  });
});

describe('validação e honeypot', () => {
  it('campos inválidos → 400 com a chave por campo, sem chamar o Turnstile', async () => {
    const { response, body } = await call(post({ ...valid, email: 'a@b' }));
    expect(response.status).toBe(400);
    expect(body).toEqual({ ok: false, errors: { email: 'invalid' } });
    expect(deps.verifyTurnstile).not.toHaveBeenCalled();
    expect(loggedOnce()).toEqual({ result: 'invalid', status: 400 });
  });

  it('honeypot preenchido → 202 sem Turnstile, limite nem Resend, e log próprio', async () => {
    const { response, body } = await call(post({ ...valid, website: 'http://spam' }));
    expect(response.status).toBe(202);
    expect(body).toEqual({ ok: true });
    expect(deps.verifyTurnstile).not.toHaveBeenCalled();
    expect(deps.check).not.toHaveBeenCalled();
    expect(deps.sendEmail).not.toHaveBeenCalled();
    expect(loggedOnce()).toEqual({ result: 'honeypot', status: 202 });
  });
});

describe('Turnstile', () => {
  it('manda o token, o IP e o segredo', async () => {
    await call(post(valid));
    expect(deps.verifyTurnstile).toHaveBeenCalledWith({
      token: valid.turnstileToken,
      ip: IP,
      secret: 'turnstile-secret',
    });
  });

  it('token inválido → 403 captcha, sem gastar o limite', async () => {
    deps.verifyTurnstile.mockResolvedValue({ success: false });
    const { response, body } = await call(post(valid));
    expect(response.status).toBe(403);
    expect(body).toEqual({ ok: false, error: 'captcha' });
    expect(deps.check).not.toHaveBeenCalled();
    expect(loggedOnce()).toEqual({ result: 'captcha', status: 403 });
  });

  it('em produção, hostname diferente do domínio → 403', async () => {
    deps.verifyTurnstile.mockResolvedValue({ success: true, hostname: 'evil.com' });
    expect((await call(post(valid))).response.status).toBe(403);
  });

  it('sem envio ligado (preview), o hostname da chave de teste passa', async () => {
    deps.env = { ...prodEnv, emailEnabled: false, deployment: 'preview' };
    deps.verifyTurnstile.mockResolvedValue({ success: true, hostname: 'example.com' });
    expect((await call(post(valid))).response.status).toBe(202);
  });
});

describe('limite', () => {
  it('limite estourado → 429 com Retry-After, sem Resend', async () => {
    deps.check.mockResolvedValue({ ok: false, retryAfterSeconds: 120 });
    const { response, body } = await call(post(valid));
    expect(response.status).toBe(429);
    expect(response.headers.get('retry-after')).toBe('120');
    expect(body).toEqual({ ok: false, error: 'rate_limited' });
    expect(deps.sendEmail).not.toHaveBeenCalled();
    expect(loggedOnce()).toEqual({ result: 'rate_limited', status: 429 });
  });

  it('o limite recebe o IP do visitante', async () => {
    await call(post(valid));
    expect(deps.check).toHaveBeenCalledWith(IP);
  });
});

describe('envio', () => {
  it('EMAIL_ENABLED desligado → 202 sem chamar a Resend', async () => {
    deps.env = { ...prodEnv, emailEnabled: false, resendApiKey: undefined };
    const { response, body } = await call(post(valid));
    expect(response.status).toBe(202);
    expect(body).toEqual({ ok: true });
    expect(deps.sendEmail).not.toHaveBeenCalled();
    expect(loggedOnce()).toEqual({ result: 'disabled', status: 202 });
  });

  it('ligado → 202, Resend com os dados validados e log com o id', async () => {
    const { response, body } = await call(post({ ...valid, name: '  Ana Souza  ' }));
    expect(response.status).toBe(202);
    expect(body).toEqual({ ok: true });
    expect(deps.sendEmail).toHaveBeenCalledWith(
      { ...valid, website: '' },
      {
        apiKey: prodEnv.resendApiKey,
        from: prodEnv.contactFrom,
        to: prodEnv.contactTo,
      },
    );
    expect(loggedOnce()).toEqual({ result: 'sent', status: 202, resendId: 'resend-id-1' });
  });
});

describe('falhas', () => {
  const stages = {
    turnstile: () => deps.verifyTurnstile.mockRejectedValue(new UpstreamError('turnstile')),
    ratelimit: () => deps.check.mockRejectedValue(new UpstreamError('ratelimit')),
    resend: () => deps.sendEmail.mockRejectedValue(new UpstreamError('resend')),
  };
  for (const [stage, fail] of Object.entries(stages)) {
    it(`falha em ${stage} → 502 send_failed, sem detalhes no corpo`, async () => {
      fail();
      const { response, body } = await call(post(valid));
      expect(response.status).toBe(502);
      expect(body).toEqual({ ok: false, error: 'send_failed' });
      expect(loggedOnce()).toEqual({ result: 'send_failed', status: 502, stage });
    });
  }

  it('erro inesperado → 502 sem stack', async () => {
    deps.sendEmail.mockRejectedValue(new TypeError('boom'));
    const { response, body } = await call(post(valid));
    expect(response.status).toBe(502);
    expect(body).toEqual({ ok: false, error: 'send_failed' });
  });

  const missing: Record<string, Partial<ContactEnv>> = {
    'chave da Resend com envio ligado': { resendApiKey: undefined },
    'destinatário com envio ligado': { contactTo: undefined },
    'segredo do Turnstile': { turnstileSecret: undefined },
    'token do Upstash': { upstashToken: undefined },
  };
  for (const [what, override] of Object.entries(missing)) {
    it(`sem ${what} → 502 na etapa config, sem chamar nada`, async () => {
      deps.env = { ...prodEnv, ...override };
      const { response } = await call(post(valid));
      expect(response.status).toBe(502);
      expect(loggedOnce()).toEqual({ result: 'send_failed', status: 502, stage: 'config' });
      expect(deps.verifyTurnstile).not.toHaveBeenCalled();
      expect(deps.sendEmail).not.toHaveBeenCalled();
    });
  }
});

describe('toda resposta', () => {
  const cases: Record<string, () => Request> = {
    '202': () => post(valid),
    '400': () => post({}),
    '405': () => new Request('https://x/api/contact', { method: 'PUT', body: '{}' }),
  };
  for (const [status, request] of Object.entries(cases)) {
    it(`${status}: JSON, sem cache, e log sem dado pessoal`, async () => {
      const { response } = await call(request());
      expect(response.status).toBe(Number(status));
      expect(response.headers.get('content-type')).toMatch(/^application\/json/);
      expect(response.headers.get('cache-control')).toBe('no-store');
      const logged = JSON.stringify(deps.log.mock.calls);
      for (const value of PERSONAL) expect(logged).not.toContain(value);
    });
  }
});
