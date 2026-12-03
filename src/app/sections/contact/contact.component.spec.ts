import { PLATFORM_ID } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { FINE_POINTER_QUERY } from '../../core/motion.service';
import { ScrollSpyService } from '../../core/scroll-spy.service';
import {
  installFakeIntersectionObserver,
  type FakeIntersection,
} from '../../../testing/fake-intersection-observer';
import { installFakeMatchMedia, type FakeMedia } from '../../../testing/fake-media';
import { stubRects } from '../../../testing/fake-rect';
import { Contact } from './contact.component';

const EMAIL = 'contato@felipemagalhaes.dev';

/** Texto do elemento com as tags, sem atributos nem comentários: "a<br>b <em>c</em>". */
function markup(el: Element): string {
  return [...el.childNodes]
    .map((node) => {
      if (node.nodeType === Node.TEXT_NODE) return node.textContent;
      if (!(node instanceof Element)) return '';
      const tag = node.tagName.toLowerCase();
      return tag === 'br' ? '<br>' : `<${tag}>${markup(node)}</${tag}>`;
    })
    .join('');
}

describe('Contact', () => {
  let io: FakeIntersection;
  let media: FakeMedia | undefined;
  let restoreClipboard: (() => void) | undefined;

  beforeEach(() => (io = installFakeIntersectionObserver()));

  afterEach(() => {
    TestBed.resetTestingModule();
    io.restore();
    media?.restore();
    media = undefined;
    restoreClipboard?.();
    restoreClipboard = undefined;
    document.getSelection()?.removeAllRanges();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  /** Põe um navigator.clipboard falso (ou nenhum, com undefined) até o fim do teste. */
  function stubClipboard(clipboard: Pick<Clipboard, 'writeText'> | undefined): void {
    const own = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
    Object.defineProperty(navigator, 'clipboard', { value: clipboard, configurable: true });
    restoreClipboard = () => {
      if (own) Object.defineProperty(navigator, 'clipboard', own);
      else delete (navigator as { clipboard?: unknown }).clipboard;
    };
  }

  async function render(): Promise<ComponentFixture<Contact>> {
    const fixture = TestBed.createComponent(Contact);
    await fixture.whenStable();
    return fixture;
  }
  const host = (f: ComponentFixture<Contact>): HTMLElement => f.nativeElement;
  const button = (f: ComponentFixture<Contact>) =>
    host(f).querySelector<HTMLButtonElement>('.side button.copy')!;
  const label = (f: ComponentFixture<Contact>) => button(f).textContent?.trim();
  const status = (f: ComponentFixture<Contact>) =>
    host(f).querySelector('.side [aria-live="polite"]')?.textContent;
  async function click(f: ComponentFixture<Contact>) {
    button(f).click();
    await f.whenStable();
  }
  async function wait(f: ComponentFixture<Contact>, ms: number) {
    vi.advanceTimersByTime(ms);
    await f.whenStable();
  }

  it('mostra o rótulo e o título em duas linhas, com "sólido?" em itálico', async () => {
    const section = host(await render()).querySelector('section#contato')!;
    expect(section.querySelector(':scope > .wrap > .eyebrow')?.textContent).toBe('Contato');
    expect(markup(section.querySelector('h2')!)).toBe('Vamos construir<br>algo <em>sólido?</em>');
  });

  it('mostra o e-mail e os links: LinkedIn e GitHub abrem em outra aba, o currículo é download', async () => {
    const f = await render();
    expect(host(f).querySelector('.side .mail')?.textContent).toBe(EMAIL);
    expect(host(f).querySelector('.side > .or')?.textContent).toBe('Ou direto');
    const links = [...host(f).querySelectorAll<HTMLAnchorElement>('.c-links > a')].map((a) => [
      a.textContent,
      a.getAttribute('href'),
      a.getAttribute('target'),
      a.getAttribute('rel'),
      a.hasAttribute('download'),
    ]);
    expect(links).toEqual([
      [
        'LinkedIn',
        'https://www.linkedin.com/in/felipe-magalh%C3%A3es-2169441a5/',
        '_blank',
        'noopener',
        false,
      ],
      ['GitHub', 'https://github.com/ALCM-bit', '_blank', 'noopener', false],
      ['Currículo (PDF)', '/cv-felipe-magalhaes.pdf', null, null, true],
    ]);
  });

  it('copia o e-mail, mostra e anuncia "copiado!" por 1,8 s e volta a "copiar e-mail"', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const writeText = vi.fn().mockResolvedValue(undefined);
    stubClipboard({ writeText });
    const f = await render();
    expect([label(f), status(f)]).toEqual(['copiar', '']);
    await click(f);
    expect(writeText).toHaveBeenCalledExactlyOnceWith(EMAIL);
    expect([label(f), status(f)]).toEqual(['copiado!', 'copiado!']);
    await wait(f, 1799);
    expect(label(f)).toBe('copiado!');
    await wait(f, 1);
    expect([label(f), status(f)]).toEqual(['copiar', '']);
  });

  it('se o navegador recusa o clipboard, seleciona o e-mail e mostra "selecionado"', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    stubClipboard({
      writeText: vi.fn().mockRejectedValue(new DOMException('negado', 'NotAllowedError')),
    });
    const f = await render();
    await click(f);
    expect(document.getSelection()?.toString()).toBe(EMAIL);
    expect([label(f), status(f)]).toEqual(['selecionado', 'selecionado']);
    await wait(f, 1800);
    expect([label(f), status(f)]).toEqual(['copiar', '']);
  });

  it('sem a API de clipboard (página em http), também seleciona o e-mail', async () => {
    stubClipboard(undefined);
    const f = await render();
    await click(f);
    expect(document.getSelection()?.toString()).toBe(EMAIL);
    expect([label(f), status(f)]).toEqual(['selecionado', 'selecionado']);
  });

  it('clicar de novo recomeça os 1,8 s', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    stubClipboard({ writeText: vi.fn().mockResolvedValue(undefined) });
    const f = await render();
    await click(f);
    await wait(f, 1000);
    await click(f);
    await wait(f, 1000);
    expect(label(f)).toBe('copiado!');
    await wait(f, 800);
    expect(label(f)).toBe('copiar');
  });

  it('a pílula de copiar mostra "copiar" e tem o nome acessível "copiar e-mail"', async () => {
    const f = await render();
    expect(label(f)).toBe('copiar');
    expect(button(f).getAttribute('aria-label')).toBe('copiar e-mail');
    expect(button(f).type).toBe('button');
  });

  it('o formulário fica antes da coluna "Ou direto"', async () => {
    const grid = host(await render()).querySelector('.c-grid')!;
    expect(grid.children[0]!.tagName).toBe('APP-CONTACT-FORM');
    expect(grid.children[1]!.classList.contains('side')).toBe(true);
  });

  it('o botão de enviar segue o ponteiro (magnético)', async () => {
    media = installFakeMatchMedia({ [FINE_POINTER_QUERY]: true });
    const rects = stubRects();
    try {
      const f = await render();
      const send = host(f).querySelector<HTMLButtonElement>('button[type="submit"]')!;
      // Caixa padrão do stub: 100 × 100 em (0, 0); o ponteiro em (60, 70) está 10 px à direita e 20 px abaixo do centro.
      send.dispatchEvent(
        new MouseEvent('pointermove', { clientX: 60, clientY: 70, bubbles: true }),
      );
      expect(send.style.transform).toMatch(/^translate\(3\.2px,\s?6\.4px\)$/);
    } finally {
      rects.restore();
    }
  });

  it("fecha com o nome em marca d'água (decorativo) e o rodapé com o link para o topo", async () => {
    const f = await render();
    const wordmark = host(f).querySelector('.wordmark')!;
    expect([wordmark.textContent, wordmark.getAttribute('aria-hidden')]).toEqual([
      'Felipe Magalhães',
      'true',
    ]);
    const foot = host(f).querySelector('.foot')!;
    expect([...foot.children].map((el) => el.textContent)).toEqual([
      '© 2026 Felipe Augusto Lopes de Carvalho Magalhães',
      'Português nativo · Inglês B1',
      'voltar ao topo ↑',
    ]);
    expect(foot.querySelector('a')?.getAttribute('href')).toBe('/#topo');
  });

  it("abaixo da dobra, a linha de contato e a marca d'água entram ao aparecer", async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      top: 2000,
      bottom: 2100,
      left: 0,
      right: 100,
      width: 100,
      height: 100,
      x: 0,
      y: 2000,
      toJSON: () => ({}),
    } as DOMRect);
    const f = await render();
    const looks = ['.c-grid', '.wordmark'].map(
      (selector) => host(f).querySelector(selector)!.classList,
    );
    expect(looks.map((classes) => [classes.contains('rv'), classes.contains('pre')])).toEqual([
      [true, true],
      [true, true],
    ]);
  });

  it('no meio da tela, o contato apaga o link ativo do menu', async () => {
    const f = await render();
    const spy = TestBed.inject(ScrollSpyService);
    const stack = document.body.appendChild(document.createElement('section'));
    const stop = spy.watch(stack, () => 'stack');
    try {
      io.enter(stack);
      expect(spy.active()).toBe('stack');
      io.enter(host(f).querySelector('section#contato')!);
      expect(spy.active()).toBeNull();
    } finally {
      stop();
      stack.remove();
    }
  });

  it('no prerender, todo o texto está no HTML e nada sai escondido', async () => {
    const server = globalThis as { ngServerMode?: boolean };
    server.ngServerMode = true;
    try {
      TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
      const f = await render();
      expect(markup(host(f).querySelector('h2')!)).toBe('Vamos construir<br>algo <em>sólido?</em>');
      expect([label(f), status(f)]).toEqual(['copiar', '']);
      expect(host(f).querySelector('.mail')?.textContent).toBe(EMAIL);
      expect(host(f).querySelectorAll('.c-links > a')).toHaveLength(3);
      expect(host(f).querySelector('.foot')?.children).toHaveLength(3);
      expect(host(f).querySelectorAll('.pre, .rv')).toHaveLength(0);
    } finally {
      delete server.ngServerMode;
    }
  });
});
