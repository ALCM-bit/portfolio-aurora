import { PLATFORM_ID } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { bands } from '../../content';
import { LANG } from '../../core/lang';
import { REDUCED_MOTION_QUERY } from '../../core/motion.service';
import {
  installFakeIntersectionObserver,
  type FakeIntersection,
} from '../../../testing/fake-intersection-observer';
import { installFakeMatchMedia, type FakeMedia } from '../../../testing/fake-media';
import { installFakeRaf, type FakeRaf } from '../../../testing/fake-raf';
import { setScrollY } from '../../../testing/fake-rect';
import { Bands } from './bands.component';

describe('Bands', () => {
  let raf: FakeRaf;
  let io: FakeIntersection;
  let media: FakeMedia | undefined;
  /** scrollWidth de cada trilha (quatro cópias): 800 px dá uma unidade de 200 px. */
  let trackWidth: number;
  let fontsLoaded: () => void;

  beforeEach(() => {
    raf = installFakeRaf();
    io = installFakeIntersectionObserver();
    trackWidth = 800;
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(() => trackWidth);
    const ready = new Promise<void>((resolve) => (fontsLoaded = resolve));
    Object.defineProperty(document, 'fonts', { configurable: true, value: { ready } });
    setScrollY(0);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    raf.restore();
    io.restore();
    media?.restore();
    media = undefined;
    vi.restoreAllMocks();
    delete (document as { fonts?: unknown }).fonts;
    setScrollY(0);
  });

  async function render(): Promise<ComponentFixture<Bands>> {
    const fixture = TestBed.createComponent(Bands);
    await fixture.whenStable();
    return fixture;
  }
  const tracks = (f: ComponentFixture<Bands>): HTMLElement[] => [
    ...f.nativeElement.querySelectorAll('.track'),
  ];
  /** Quanto cada trilha andou para a esquerda (o -x do translate3d). */
  const positions = (f: ComponentFixture<Bands>) =>
    tracks(f).map((el) => {
      const match = /translate3d\((-?[\d.e+-]+)px/.exec(el.style.transform);
      return match ? 0 - Number(match[1]) : null;
    });

  it('duas trilhas com quatro cópias das palavras, escondidas de leitores de tela', async () => {
    const f = await render();
    expect(f.nativeElement.querySelector('.bands')?.getAttribute('aria-hidden')).toBe('true');
    const words = (el: HTMLElement) =>
      [...el.querySelectorAll('span')].map((span) => span.textContent);
    const [one, two] = tracks(f);
    expect(words(one)).toEqual([
      ...bands.primary.map((word) => word.pt),
      ...bands.primary.map((word) => word.pt),
      ...bands.primary.map((word) => word.pt),
      ...bands.primary.map((word) => word.pt),
    ]);
    expect(words(two)).toEqual([
      ...bands.secondary.map((word) => word.pt),
      ...bands.secondary.map((word) => word.pt),
      ...bands.secondary.map((word) => word.pt),
      ...bands.secondary.map((word) => word.pt),
    ]);
  });

  it('em /en, as palavras das faixas saem em inglês', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LANG, useValue: 'en' }] });
    const [one] = tracks(await render());
    expect([...one.querySelectorAll('span')].slice(0, 8).map((span) => span.textContent)).toEqual([
      'C#',
      '.NET 8',
      'DDD',
      'Microservices',
      'AWS',
      'Clean Architecture',
      'Docker',
      'Messaging',
    ]);
  });

  it('a 2ª trilha começa meia unidade adiante', async () => {
    const f = await render();
    expect(positions(f)).toEqual([0, 100]);
  });

  it('mede de novo quando as fontes terminam de carregar', async () => {
    const f = await render();
    trackWidth = 320; // com a fonte certa, a unidade cai para 80 px: a 2ª trilha passa a 100 % 80
    fontsLoaded();
    await f.whenStable();
    expect(positions(f)).toEqual([0, 20]);
  });

  it('mede de novo no resize', async () => {
    const f = await render();
    trackWidth = 320;
    window.dispatchEvent(new Event('resize'));
    expect(positions(f)).toEqual([0, 20]);
  });

  it('anima em sentidos opostos só enquanto está na tela', async () => {
    const f = await render();
    io.enter(f.nativeElement);
    raf.frame();
    const [one, two] = positions(f);
    expect(one).toBeCloseTo(0.7);
    expect(two).toBeCloseTo(99.3);

    io.leave(f.nativeElement);
    expect(raf.pending()).toBe(0);
  });

  it('rolar para cima acelera as trilhas no sentido contrário', async () => {
    setScrollY(1000);
    const f = await render();
    io.enter(f.nativeElement);
    setScrollY(800);
    window.dispatchEvent(new Event('scroll'));
    raf.frame();
    // velocidade -200 → impulso clamp(-200, ±80) × .35 = -28 → passo -(0.7 + 28) = -28.7 px
    const [one, two] = positions(f);
    expect(one).toBeCloseTo(200 - 28.7);
    expect(two).toBeCloseTo(100 + 28.7);
  });

  it('com reduced motion, as trilhas ficam paradas e nada observa a tela', async () => {
    media = installFakeMatchMedia({ [REDUCED_MOTION_QUERY]: true });
    const f = await render();
    expect(io.observing(f.nativeElement)).toBe(false);
    raf.frame();
    raf.frame();
    expect(positions(f)).toEqual([0, 100]);
  });

  it('nada roda no servidor', async () => {
    const server = globalThis as { ngServerMode?: boolean };
    server.ngServerMode = true;
    try {
      TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
      const f = await render();
      expect(tracks(f).map((el) => el.style.transform)).toEqual(['', '']);
      expect(io.observing(f.nativeElement)).toBe(false);
    } finally {
      delete server.ngServerMode;
    }
  });
});
