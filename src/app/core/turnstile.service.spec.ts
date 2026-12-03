import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { LANG } from './lang';
import { TURNSTILE_SITE_KEY } from './turnstile-site-key';
import { TOKEN_TIMEOUT_MS, TURNSTILE_SCRIPT, TurnstileService } from './turnstile.service';

interface RenderOptions {
  sitekey: string;
  appearance: string;
  language: string;
  'refresh-expired': string;
  callback: (token: string) => void;
  'expired-callback': () => void;
  'error-callback': () => void;
}

/** `window.turnstile` falso: guarda as opções do render para o teste disparar os callbacks. */
function fakeTurnstile() {
  const fake = {
    options: undefined as RenderOptions | undefined,
    render: vi.fn((_el: HTMLElement, options: RenderOptions) => {
      fake.options = options;
      return 'widget-1';
    }),
    reset: vi.fn(),
  };
  return fake;
}

const scripts = () => document.head.querySelectorAll(`script[src="${TURNSTILE_SCRIPT}"]`);

describe('TurnstileService', () => {
  let service: TurnstileService;
  let container: HTMLElement;
  let fake: ReturnType<typeof fakeTurnstile>;

  /** Simula o script do Cloudflare terminando de carregar. */
  function loadScript() {
    Object.assign(window, { turnstile: fake });
    scripts()[0]!.dispatchEvent(new Event('load'));
  }

  beforeEach(() => {
    fake = fakeTurnstile();
    service = TestBed.inject(TurnstileService);
    container = document.createElement('div');
  });

  afterEach(() => {
    scripts().forEach((script) => script.remove());
    delete (window as { turnstile?: unknown }).turnstile;
    vi.useRealTimers();
  });

  it('carrega o script uma vez só, mesmo com dois attach', () => {
    service.attach(container);
    service.attach(container);
    expect(scripts()).toHaveLength(1);
    expect(TURNSTILE_SCRIPT).toBe(
      'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit',
    );
  });

  it('depois do script, renderiza o widget invisível com a chave do site', () => {
    service.attach(container);
    loadScript();
    expect(fake.render).toHaveBeenCalledTimes(1);
    expect(fake.render.mock.calls[0]![0]).toBe(container);
    expect(fake.options).toMatchObject({
      sitekey: TURNSTILE_SITE_KEY,
      appearance: 'interaction-only',
      'refresh-expired': 'auto',
    });
  });

  it('token() espera o callback e resolve com o token', async () => {
    service.attach(container);
    const token = service.token();
    loadScript();
    fake.options!.callback('tok-1');
    expect(await token).toBe('tok-1');
    expect(await service.token()).toBe('tok-1');
  });

  it('sem token em 10 s, token() rejeita', async () => {
    vi.useFakeTimers();
    service.attach(container);
    const token = service.token();
    const settled = vi.fn();
    token.catch(settled);
    await vi.advanceTimersByTimeAsync(TOKEN_TIMEOUT_MS - 1);
    expect(settled).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(1);
    expect(settled).toHaveBeenCalled();
    expect(TOKEN_TIMEOUT_MS).toBe(10_000);
  });

  it('token expirado: o próximo token() espera o novo', async () => {
    service.attach(container);
    loadScript();
    fake.options!.callback('velho');
    fake.options!['expired-callback']();
    const token = service.token();
    fake.options!.callback('novo');
    expect(await token).toBe('novo');
  });

  it('reset() reinicia o widget e descarta o token usado', async () => {
    service.attach(container);
    loadScript();
    fake.options!.callback('usado');
    service.reset();
    expect(fake.reset).toHaveBeenCalledWith('widget-1');
    const token = service.token();
    fake.options!.callback('outro');
    expect(await token).toBe('outro');
  });

  it('se o script não carrega (bloqueado), token() rejeita sem esperar os 10 s', async () => {
    service.attach(container);
    const token = service.token();
    scripts()[0]!.dispatchEvent(new Event('error'));
    await expect(token).rejects.toThrow();
    await expect(service.token()).rejects.toThrow();
  });

  it('erro do widget rejeita quem está esperando', async () => {
    service.attach(container);
    loadScript();
    const token = service.token();
    fake.options!['error-callback']();
    await expect(token).rejects.toThrow();
  });

  it.each([
    ['pt', 'pt-br'],
    ['en', 'en'],
  ] as const)('o widget fala o idioma da página (%s)', (lang, expected) => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: LANG, useValue: lang }] });
    service = TestBed.inject(TurnstileService);
    service.attach(container);
    loadScript();
    expect(fake.options!.language).toBe(expected);
  });

  it('no servidor, attach não toca no documento', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    TestBed.inject(TurnstileService).attach(container);
    expect(scripts()).toHaveLength(0);
  });
});
