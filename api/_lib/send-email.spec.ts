import { describe, expect, it, vi } from 'vitest';
import type { ContactRequest } from '../../shared/contact.schema';
import { buildBody, buildSubject, sendContactEmail } from './send-email';
import { rejectionOf } from './test-utils';
import { UpstreamError } from './upstream-error';

const input: ContactRequest = {
  name: 'Ana',
  email: 'ana@x.com',
  company: 'Acme',
  message: 'Olá, Felipe!\nTudo bem?',
  website: '',
  turnstileToken: 'tok',
};
const cfg = {
  apiKey: 're_chave_falsa_123456789',
  from: 'Portfólio <contato@send.felipemagalhaes.dev>',
  to: 'felipe@felipemagalhaes.dev',
};

describe('assunto e corpo', () => {
  it('assunto com e sem empresa', () => {
    expect(buildSubject('Ana', 'Acme')).toBe('[Portfólio] Ana — Acme');
    expect(buildSubject('Ana', '')).toBe('[Portfólio] Ana');
  });

  it('corpo em texto puro com os campos e a mensagem', () => {
    expect(buildBody(input)).toBe(
      'Nome: Ana\nE-mail: ana@x.com\nEmpresa: Acme\n\nOlá, Felipe!\nTudo bem?',
    );
  });

  it('sem empresa, a linha Empresa não aparece', () => {
    expect(buildBody({ ...input, company: '' })).toBe(
      'Nome: Ana\nE-mail: ana@x.com\n\nOlá, Felipe!\nTudo bem?',
    );
  });
});

describe('sendContactEmail', () => {
  it('manda para a Resend com replyTo do visitante e devolve o id', async () => {
    const fetchFn = vi.fn<typeof fetch>(async () => Response.json({ id: 'abc' }));
    expect(await sendContactEmail(input, cfg, fetchFn)).toEqual({ id: 'abc' });

    const [url, init] = fetchFn.mock.calls[0]!;
    expect(url).toBe('https://api.resend.com/emails');
    expect(init?.method).toBe('POST');
    expect(init?.signal).toBeInstanceOf(AbortSignal);
    const headers = new Headers(init?.headers);
    expect(headers.get('authorization')).toBe(`Bearer ${cfg.apiKey}`);
    expect(headers.get('content-type')).toBe('application/json');
    expect(JSON.parse(String(init?.body))).toEqual({
      from: cfg.from,
      to: [cfg.to],
      reply_to: 'ana@x.com',
      subject: '[Portfólio] Ana — Acme',
      text: buildBody(input),
    });
  });

  const failures: Record<string, typeof fetch> = {
    'status 422': vi.fn(async () => Response.json({ message: 'inválido' }, { status: 422 })),
    'resposta sem id': vi.fn(async () => Response.json({})),
    'fetch rejeitado': vi.fn(async () => {
      throw new TypeError('fetch failed');
    }),
  };
  for (const [when, fetchFn] of Object.entries(failures)) {
    it(`${when} → UpstreamError na etapa resend, sem a chave nem o e-mail na mensagem`, async () => {
      const error = (await rejectionOf(sendContactEmail(input, cfg, fetchFn))) as UpstreamError;
      expect(error).toBeInstanceOf(UpstreamError);
      expect(error.stage).toBe('resend');
      expect(String(error.message)).not.toContain(cfg.apiKey);
      expect(String(error.message)).not.toContain(input.email);
    });
  }
});
