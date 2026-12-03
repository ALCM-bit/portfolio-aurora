import { PLATFORM_ID } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { LANG } from '../../core/lang';
import { FINE_POINTER_QUERY } from '../../core/motion.service';
import { ScrollSpyService } from '../../core/scroll-spy.service';
import {
  installFakeIntersectionObserver,
  type FakeIntersection,
} from '../../../testing/fake-intersection-observer';
import { installFakeMatchMedia, type FakeMedia } from '../../../testing/fake-media';
import { Stack } from './stack.component';

describe('Stack', () => {
  let io: FakeIntersection;
  let media: FakeMedia | undefined;

  beforeEach(() => (io = installFakeIntersectionObserver()));

  afterEach(() => {
    TestBed.resetTestingModule();
    io.restore();
    media?.restore();
    media = undefined;
    vi.restoreAllMocks();
  });

  async function render(): Promise<ComponentFixture<Stack>> {
    const fixture = TestBed.createComponent(Stack);
    await fixture.whenStable();
    return fixture;
  }
  const host = (f: ComponentFixture<Stack>): HTMLElement => f.nativeElement;
  const columns = (f: ComponentFixture<Stack>) => [
    ...host(f).querySelectorAll<HTMLElement>('.stack > .card'),
  ];
  const bars = (card: HTMLElement) => [...card.querySelectorAll<HTMLElement>(':scope > .lvl > li')];
  const texts = (root: Element, selector: string) =>
    [...root.querySelectorAll(selector)].map((el) => el.textContent);

  it('mostra o cabeçalho com a explicação dos níveis', async () => {
    const header = host(await render()).querySelector('header.sec')!;
    expect([
      texts(header, '.eyebrow'),
      texts(header, 'h2'),
      texts(header, 'h2 em'),
      texts(header, 'p'),
    ]).toEqual([
      ['Stack'],
      ['Ferramentas do dia a dia'],
      ['dia a dia'],
      ['Os níveis são os do meu currículo: básico, competente e experiente.'],
    ]);
  });

  it('três colunas na ordem, com título e nota; só Front-end é secundária (.side)', async () => {
    const all = columns(await render());
    expect(
      all.map((card) => [texts(card, ':scope > div > h3')[0], texts(card, ':scope > div > p')[0]]),
    ).toEqual([
      ['Back-end', 'onde passo a maior parte do tempo'],
      ['Arquitetura e nuvem', 'como as peças se encaixam'],
      ['Front-end', 'o bastante para entregar ponta a ponta'],
    ]);
    expect(all.map((card) => card.classList.contains('side'))).toEqual([false, false, true]);
  });

  it('em /en, ferramentas e níveis saem em inglês', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LANG, useValue: 'en' }] });
    const [, architecture] = columns(await render());
    expect(
      bars(architecture).map((li) => [
        li.querySelector('b')?.textContent,
        li.querySelector('span')?.textContent,
      ]),
    ).toEqual([
      ['Microservices', 'competent'],
      ['DDD', 'competent'],
      ['Docker', 'competent'],
      ['AWS', 'competent'],
    ]);
  });

  it('cada ferramenta mostra o nível em texto e a barra na largura do nível (34/67/100 %)', async () => {
    const all = columns(await render());
    const rows = all.map((card) =>
      bars(card).map((li) => [
        li.querySelector('b')?.textContent,
        li.querySelector('span')?.textContent,
        li.style.getPropertyValue('--p'),
      ]),
    );
    expect(rows).toEqual([
      [
        ['C#', 'experiente', '100%'],
        ['.NET', 'experiente', '100%'],
        ['SQL', 'competente', '67%'],
        ['Oracle', 'competente', '67%'],
        ['MongoDB', 'básico', '34%'],
      ],
      [
        ['Microsserviços', 'competente', '67%'],
        ['DDD', 'competente', '67%'],
        ['Docker', 'competente', '67%'],
        ['AWS', 'competente', '67%'],
      ],
      [
        ['Angular', 'competente', '67%'],
        ['TypeScript', 'competente', '67%'],
        ['HTML', 'competente', '67%'],
        ['CSS', 'competente', '67%'],
        ['JavaScript', 'básico', '34%'],
      ],
    ]);
  });

  it('as barras de cada coluna crescem em sequência: --dl = .15 + i × .09 s', async () => {
    const all = columns(await render());
    expect(all.map((card) => bars(card).map((li) => li.style.getPropertyValue('--dl')))).toEqual([
      ['0.15s', '0.24s', '0.33s', '0.42s', '0.51s'],
      ['0.15s', '0.24s', '0.33s', '0.42s'],
      ['0.15s', '0.24s', '0.33s', '0.42s', '0.51s'],
    ]);
  });

  it('abaixo da dobra, as colunas entram ao aparecer e o título sobe pela máscara', async () => {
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
    expect(
      columns(f).map((card) => [card.classList.contains('rv'), card.classList.contains('pre')]),
    ).toEqual([
      [true, true],
      [true, true],
      [true, true],
    ]);
    expect(host(f).querySelector('header.sec')?.classList).toContain('pre');
  });

  it('a luz segue o ponteiro dentro de cada coluna', async () => {
    media = installFakeMatchMedia({ [FINE_POINTER_QUERY]: true });
    const f = await render();
    for (const card of columns(f)) {
      card.dispatchEvent(
        new MouseEvent('pointermove', { clientX: 30, clientY: 40, bubbles: true }),
      );
    }
    expect(columns(f).map((card) => card.style.getPropertyValue('--mx'))).toEqual([
      '30px',
      '30px',
      '30px',
    ]);
  });

  it('é a seção "stack" do scroll spy', async () => {
    const f = await render();
    io.enter(host(f).querySelector('section#stack')!);
    expect(TestBed.inject(ScrollSpyService).active()).toBe('stack');
  });

  it('no prerender, todas as ferramentas e níveis estão no HTML, com as barras cheias', async () => {
    const server = globalThis as { ngServerMode?: boolean };
    server.ngServerMode = true;
    try {
      TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
      const f = await render();
      expect(texts(host(f), '.lvl b')).toHaveLength(14);
      expect(new Set(texts(host(f), '.lvl span'))).toEqual(
        new Set(['básico', 'competente', 'experiente']),
      );
      expect(columns(f).map((card) => card.classList.contains('pre'))).toEqual([
        false,
        false,
        false,
      ]);
    } finally {
      delete server.ngServerMode;
    }
  });
});
