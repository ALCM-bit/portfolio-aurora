import { PLATFORM_ID } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { CONTACT_LIMITS } from '../../../../shared/contact.schema';
import { CONTACT_SEND, type ContactBody, type SendResult } from '../../core/contact-api';
import { TurnstileService } from '../../core/turnstile.service';
import { ContactForm } from './contact-form.component';

type Field = 'name' | 'email' | 'company' | 'message';

/** Promise que o teste resolve quando quiser (resposta da API, token do Turnstile). */
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((res, rej) => ((resolve = res), (reject = rej)));
  return { promise, resolve, reject };
}

const filled: Record<Field, string> = {
  name: 'Ana Souza',
  email: 'ana@example.com',
  company: 'Acme',
  message: 'Olá, Felipe! Vamos conversar?',
};

describe('ContactForm', () => {
  let send: ReturnType<typeof vi.fn<(body: ContactBody) => Promise<SendResult>>>;
  let turnstile: {
    attach: ReturnType<typeof vi.fn>;
    token: ReturnType<typeof vi.fn>;
    reset: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    send = vi.fn(async () => ({ kind: 'sent' }) as SendResult);
    turnstile = {
      attach: vi.fn(),
      token: vi.fn(async () => 'tok-1'),
      reset: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        { provide: CONTACT_SEND, useValue: send },
        { provide: TurnstileService, useValue: turnstile },
      ],
    });
  });

  afterEach(() => TestBed.resetTestingModule());

  async function render(): Promise<ComponentFixture<ContactForm>> {
    const fixture = TestBed.createComponent(ContactForm);
    await fixture.whenStable();
    return fixture;
  }
  const host = (f: ComponentFixture<ContactForm>): HTMLElement => f.nativeElement;
  const input = (f: ComponentFixture<ContactForm>, field: Field) =>
    host(f).querySelector<HTMLInputElement | HTMLTextAreaElement>(`#cf-${field}`)!;
  const submitButton = (f: ComponentFixture<ContactForm>) =>
    host(f).querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const errorOf = (f: ComponentFixture<ContactForm>, field: Field) =>
    host(f).querySelector(`#cf-${field}-error`)?.textContent?.trim() ?? null;
  const status = (f: ComponentFixture<ContactForm>) =>
    host(f).querySelector('[aria-live="polite"]')?.textContent?.trim();

  async function type(f: ComponentFixture<ContactForm>, field: Field, value: string) {
    const el = input(f, field);
    el.value = value;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    await f.whenStable();
  }
  async function blur(f: ComponentFixture<ContactForm>, field: Field) {
    input(f, field).dispatchEvent(new FocusEvent('blur'));
    await f.whenStable();
  }
  async function fill(f: ComponentFixture<ContactForm>, values = filled) {
    for (const [field, value] of Object.entries(values)) await type(f, field as Field, value);
  }
  async function submit(f: ComponentFixture<ContactForm>) {
    submitButton(f).click();
    await settle(f);
  }
  async function settle(f: ComponentFixture<ContactForm>) {
    for (let i = 0; i < 5; i++) {
      await new Promise((resolve) => setTimeout(resolve));
      await f.whenStable();
    }
  }

  it('no prerender, os campos e o aviso estão no HTML e o botão de enviar sai desabilitado', async () => {
    const server = globalThis as { ngServerMode?: boolean };
    server.ngServerMode = true;
    try {
      TestBed.overrideProvider(PLATFORM_ID, { useValue: 'server' });
      const f = await render();
      for (const field of ['name', 'email', 'company', 'message'] as Field[]) {
        expect(input(f, field), field).not.toBeNull();
        expect(host(f).querySelector(`label[for="cf-${field}"]`), field).not.toBeNull();
      }
      expect(host(f).textContent).toContain('Uso seus dados só para responder esta mensagem.');
      expect(submitButton(f).disabled).toBe(true);
      const form = host(f).querySelector('form')!;
      expect(form.hasAttribute('action')).toBe(false);
      expect(form.getAttribute('method')).not.toBe('get');
    } finally {
      delete server.ngServerMode;
    }
  });

  it('no navegador, o botão de enviar habilita', async () => {
    expect(submitButton(await render()).disabled).toBe(false);
  });

  it('enviar vazio mostra os obrigatórios, foca o Nome e não envia', async () => {
    const f = await render();
    await submit(f);
    expect(errorOf(f, 'name')).toBe('Escreva seu nome.');
    expect(errorOf(f, 'email')).toBe('Escreva seu e-mail.');
    expect(errorOf(f, 'company')).toBeNull();
    expect(errorOf(f, 'message')).toBe('Escreva sua mensagem.');
    expect(document.activeElement).toBe(input(f, 'name'));
    expect(input(f, 'name').getAttribute('aria-invalid')).toBe('true');
    expect(input(f, 'name').getAttribute('aria-describedby')).toBe('cf-name-error');
    expect(send).not.toHaveBeenCalled();
    expect(turnstile.token).not.toHaveBeenCalled();
  });

  it('o erro aparece ao sair do campo, e só no campo tocado', async () => {
    const f = await render();
    await type(f, 'email', 'a@b');
    expect(errorOf(f, 'email')).toBeNull();
    await blur(f, 'email');
    expect(errorOf(f, 'email')).toBe('Confira o e-mail.');
    expect(errorOf(f, 'name')).toBeNull();
    expect(input(f, 'name').hasAttribute('aria-invalid')).toBe(false);
  });

  it('envio válido: espera o token e manda os campos, o honeypot vazio e o token', async () => {
    const f = await render();
    await fill(f);
    await submit(f);
    expect(turnstile.token).toHaveBeenCalled();
    expect(send).toHaveBeenCalledExactlyOnceWith({
      ...filled,
      website: '',
      turnstileToken: 'tok-1',
    });
  });

  it('enquanto envia, o botão fica aria-disabled com "Enviando…" (o foco fica nele) e um segundo envio não sai', async () => {
    const response = deferred<SendResult>();
    send.mockReturnValue(response.promise);
    const f = await render();
    await fill(f);
    await submit(f);
    expect(submitButton(f).getAttribute('aria-disabled')).toBe('true');
    expect(submitButton(f).disabled).toBe(false);
    expect(submitButton(f).textContent).toContain('Enviando…');
    host(f)
      .querySelector('form')!
      .dispatchEvent(new Event('submit', { cancelable: true }));
    await settle(f);
    expect(send).toHaveBeenCalledTimes(1);
    submitButton(f).click();
    await settle(f);
    expect(send).toHaveBeenCalledTimes(1);
    response.resolve({ kind: 'sent' });
    await settle(f);
    expect(submitButton(f).hasAttribute('aria-disabled')).toBe(false);
  });

  it('sucesso: anuncia, limpa os campos sem mostrar erro', async () => {
    const f = await render();
    await fill(f);
    await submit(f);
    expect(status(f)).toBe('Mensagem enviada. Respondo em até 2 dias úteis.');
    for (const field of ['name', 'email', 'company', 'message'] as Field[]) {
      expect(input(f, field).value, field).toBe('');
      expect(errorOf(f, field), field).toBeNull();
    }
  });

  const results: [string, SendResult][] = [
    ['sent', { kind: 'sent' }],
    ['invalid', { kind: 'invalid', errors: { email: 'invalid' } }],
    ['rate_limited', { kind: 'rate_limited' }],
    ['failed', { kind: 'failed' }],
  ];
  for (const [kind, result] of results) {
    it(`depois de ${kind}, o widget é reiniciado (token de uso único)`, async () => {
      send.mockResolvedValue(result);
      const f = await render();
      await fill(f);
      await submit(f);
      expect(turnstile.reset).toHaveBeenCalledTimes(1);
    });
  }

  it('erro de campo vindo do servidor: mensagem sob o campo e foco nele', async () => {
    send.mockResolvedValue({ kind: 'invalid', errors: { email: 'invalid' } });
    const f = await render();
    await fill(f);
    await submit(f);
    expect(errorOf(f, 'email')).toBe('Confira o e-mail.');
    expect(document.activeElement).toBe(input(f, 'email'));
  });

  it('429: avisa e mantém o texto', async () => {
    send.mockResolvedValue({ kind: 'rate_limited' });
    const f = await render();
    await fill(f);
    await submit(f);
    expect(status(f)).toBe('Muitas tentativas. Tente de novo em alguns minutos.');
    expect(input(f, 'message').value).toBe(filled.message);
  });

  it('falha: avisa para usar o e-mail ao lado e mantém o texto', async () => {
    send.mockResolvedValue({ kind: 'failed' });
    const f = await render();
    await fill(f);
    await submit(f);
    expect(status(f)).toBe('Não consegui enviar agora. Escreva direto para o e-mail ao lado.');
    for (const field of ['name', 'email', 'company', 'message'] as Field[]) {
      expect(input(f, field).value, field).toBe(filled[field]);
    }
  });

  it('sem token do Turnstile: falha, mantém o texto e não chama a API', async () => {
    turnstile.token.mockRejectedValue(new Error('bloqueado'));
    const f = await render();
    await fill(f);
    await submit(f);
    expect(status(f)).toBe('Não consegui enviar agora. Escreva direto para o e-mail ao lado.');
    expect(send).not.toHaveBeenCalled();
    expect(input(f, 'name').value).toBe(filled.name);
  });

  it('honeypot preenchido vai no corpo como website', async () => {
    const f = await render();
    await fill(f);
    host(f).querySelector<HTMLInputElement>('input[name="website"]')!.value = 'http://spam';
    await submit(f);
    expect(send.mock.calls[0]![0].website).toBe('http://spam');
  });

  it('o honeypot fica fora do teclado, do preenchimento automático e dos leitores de tela', async () => {
    const honeypot = host(await render()).querySelector<HTMLInputElement>('input[name="website"]')!;
    expect(honeypot.tabIndex).toBe(-1);
    expect(honeypot.getAttribute('autocomplete')).toBe('off');
    expect(honeypot.closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('contador em unidades UTF-16 e maxlength de cada campo pelos limites do schema', async () => {
    const f = await render();
    await type(f, 'message', '😀'.repeat(1000));
    expect(host(f).querySelector('.count')?.textContent?.trim()).toBe('2000 / 2000');
    expect(input(f, 'name').maxLength).toBe(CONTACT_LIMITS.name.max);
    expect(input(f, 'email').maxLength).toBe(CONTACT_LIMITS.email.max);
    expect(input(f, 'company').maxLength).toBe(CONTACT_LIMITS.company.max);
    expect(input(f, 'message').maxLength).toBe(CONTACT_LIMITS.message.max);
  });

  it('o Turnstile só começa no primeiro foco dentro do formulário', async () => {
    const f = await render();
    expect(turnstile.attach).not.toHaveBeenCalled();
    input(f, 'name').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    input(f, 'email').dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(turnstile.attach).toHaveBeenCalledTimes(1);
    expect(turnstile.attach.mock.calls[0]![0]).toBeInstanceOf(HTMLElement);
  });

  it('preenchimento automático com os nomes certos', async () => {
    const f = await render();
    expect(
      (['name', 'email', 'company', 'message'] as Field[]).map((field) =>
        input(f, field).getAttribute('autocomplete'),
      ),
    ).toEqual(['name', 'email', 'organization', 'off']);
  });
});
