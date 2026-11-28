import { PLATFORM_ID } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { FINE_POINTER_QUERY, REDUCED_MOTION_QUERY } from '../../core/motion.service';
import { ScrollSpyService } from '../../core/scroll-spy.service';
import {
  installFakeIntersectionObserver,
  type FakeIntersection,
} from '../../../testing/fake-intersection-observer';
import { installFakeMatchMedia, type FakeMedia } from '../../../testing/fake-media';
import { installFakeRaf, type FakeRaf } from '../../../testing/fake-raf';
import { About } from './about.component';

const STATEMENT =
  'Fullstack no papel, back-end por escolha. Construo APIs em C# e .NET, modelo domínios com DDD e ajudo sistemas legados a virarem microsserviços sem parar a operação.';

describe('About', () => {
  let raf: FakeRaf;
  let io: FakeIntersection;
  let media: FakeMedia | undefined;
  /** Caixa da frase na janela (1000 px de altura nestes testes). */
  let say: { top: number; height: number };
  /** Topo de todo o resto (cartões): 0 fica acima da dobra. */
  let pageTop: number;

  beforeEach(() => {
    raf = installFakeRaf();
    io = installFakeIntersectionObserver();
    say = { top: 2000, height: 220 };
    pageTop = 0;
    Object.defineProperty(window, 'innerHeight', { value: 1000, configurable: true });
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const { top, height } = this.classList.contains('say') ? say : { top: pageTop, height: 100 };
      return {
        top,
        height,
        bottom: top + height,
        left: 0,
        right: 100,
        width: 100,
        x: 0,
        y: top,
        toJSON: () => ({}),
      } as DOMRect;
    });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    raf.restore();
    io.restore();
    media?.restore();
    media = undefined;
    vi.restoreAllMocks();
    Object.defineProperty(window, 'innerHeight', { value: 768, configurable: true });
  });

  async function render(): Promise<ComponentFixture<About>> {
    const fixture = TestBed.createComponent(About);
    await fixture.whenStable();
    return fixture;
  }
  const host = (f: ComponentFixture<About>): HTMLElement => f.nativeElement;
  const statement = (f: ComponentFixture<About>) => host(f).querySelector<HTMLElement>('p.say')!;
  const words = (f: ComponentFixture<About>) => [
    ...host(f).querySelectorAll<HTMLElement>('.say .wd'),
  ];
  const litFlags = (f: ComponentFixture<About>) => words(f).map((w) => w.classList.contains('lit'));
  const texts = (f: ComponentFixture<About>, selector: string) =>
    [...host(f).querySelectorAll(selector)].map((el) => el.textContent);
  const cards = (f: ComponentFixture<About>) => [
    ...host(f).querySelectorAll<HTMLElement>('.bento > .card'),
  ];

  /** Põe o topo da frase em `top` e entrega o quadro de scroll. */
  async function moveStatementTo(f: ComponentFixture<About>, top: number) {
    say.top = top;
    window.dispatchEvent(new Event('scroll'));
    raf.frame();
    await f.whenStable();
  }

  it('no prerender, a frase sai inteira em palavras .wd, com a ênfase em <em> e sem escurecer', async () => {
    const server = globalThis as { ngServerMode?: boolean };
    server.ngServerMode = true;
    try {
      TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
      const f = await render();
      expect(statement(f).textContent).toBe(STATEMENT);
      expect(words(f).map((w) => w.textContent)).toEqual(STATEMENT.split(' '));
      expect(texts(f, '.say em')).toEqual(['back-end por escolha.', 'sem parar a operação.']);
      expect(statement(f).classList).not.toContain('dim');
    } finally {
      delete server.ngServerMode;
    }
  });

  it('no navegador, as palavras acendem conforme a frase sobe na tela', async () => {
    const f = await render();
    expect(statement(f).classList).toContain('dim');
    expect(litFlags(f).filter(Boolean)).toHaveLength(0);
    await moveStatementTo(f, 610); // (860 − 610) / (220 + 280) = metade: 13,5 das 27 palavras
    expect(litFlags(f)).toEqual(words(f).map((_, i) => i < 14));
    await moveStatementTo(f, -1000);
    expect(litFlags(f).every(Boolean)).toBe(true);
  });

  it('com reduced motion, a frase fica toda acesa', async () => {
    media = installFakeMatchMedia({ [REDUCED_MOTION_QUERY]: true });
    const f = await render();
    await moveStatementTo(f, 610);
    expect(statement(f).classList).not.toContain('dim');
  });

  it('o bento segue a ordem do protótipo: Agora, incidentes, SLA, relógio, processos, formação, princípios', async () => {
    const f = await render();
    const layout = cards(f).map((card) =>
      [...card.classList].filter((name) => name.startsWith('c-') || name === 'sm').join('.'),
    );
    expect(layout).toEqual(['c-now', 'c-m', 'c-m.sm', 'c-clock', 'c-m', 'c-edu', 'c-how']);
    expect(texts(f, '.c-now h3')).toEqual(['MXM Sistemas']);
    expect(texts(f, '.num')).toEqual(['~6/semana', '8–40h', '50–100']);
    expect(host(f).querySelector('.c-clock .clock')).not.toBeNull();
    expect(texts(f, '.c-edu h3')).toEqual(['Da mecatrônica à arquitetura de software.']);
    expect(texts(f, '.c-edu h3 em')).toEqual(['arquitetura de software.']);
    expect(texts(f, '.edu b')).toEqual([
      'Técnico em Mecatrônica',
      'Ciência da Computação',
      'Pós em Arquitetura de Software',
    ]);
    expect(texts(f, '.how b')).toEqual([
      'Domínio primeiro',
      'Acoplamento baixo',
      'Migração em fatias',
      'Observável',
    ]);
  });

  it('"Sobre" é o h2 da seção; anéis e setas decorativos ficam fora do leitor de tela', async () => {
    const f = await render();
    const heading = host(f).querySelector('section#sobre h2');
    expect(heading?.textContent).toBe('Sobre');
    expect(heading?.classList).toContain('eyebrow');
    expect(host(f).querySelector('.pulse')?.getAttribute('aria-hidden')).toBe('true');
    const arrows = [...host(f).querySelectorAll('.how i')];
    expect(arrows.map((i) => i.getAttribute('aria-hidden'))).toEqual([
      'true',
      'true',
      'true',
      'true',
    ]);
  });

  it('abaixo da dobra, os cartões entram ao aparecer e os números contam a partir de zero', async () => {
    pageTop = 2000;
    const f = await render();
    expect(cards(f).map((card) => card.classList.contains('pre'))).toEqual(
      cards(f).map(() => true),
    );
    expect(texts(f, '.num')).toEqual(['~0/semana', '0–0h', '0–0']);
  });

  it('a luz segue o ponteiro dentro de cada cartão', async () => {
    media = installFakeMatchMedia({ [FINE_POINTER_QUERY]: true });
    const f = await render();
    for (const card of cards(f)) {
      card.dispatchEvent(
        new MouseEvent('pointermove', { clientX: 30, clientY: 40, bubbles: true }),
      );
    }
    expect(cards(f).map((card) => card.style.getPropertyValue('--mx'))).toEqual(
      cards(f).map(() => '30px'),
    );
  });

  it('é a seção "sobre" do scroll spy', async () => {
    const f = await render();
    io.enter(host(f).querySelector('section#sobre')!);
    expect(TestBed.inject(ScrollSpyService).active()).toBe('sobre');
  });
});
