import { PLATFORM_ID } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { LANG } from '../../core/lang';
import { REDUCED_MOTION_QUERY } from '../../core/motion.service';
import { ScrollSpyService } from '../../core/scroll-spy.service';
import {
  installFakeIntersectionObserver,
  type FakeIntersection,
} from '../../../testing/fake-intersection-observer';
import { installFakeMatchMedia, type FakeMedia } from '../../../testing/fake-media';
import { installFakeRaf, type FakeRaf } from '../../../testing/fake-raf';
import { stubRects } from '../../../testing/fake-rect';
import { DECK_QUERY, Projects } from './projects.component';

describe('Projects', () => {
  let raf: FakeRaf;
  let io: FakeIntersection;
  let media: FakeMedia | undefined;

  beforeEach(() => {
    raf = installFakeRaf();
    io = installFakeIntersectionObserver();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    raf.restore();
    io.restore();
    media?.restore();
    media = undefined;
    vi.restoreAllMocks();
  });

  async function render(
    queries: Record<string, boolean> = {},
  ): Promise<ComponentFixture<Projects>> {
    media = installFakeMatchMedia(queries);
    const fixture = TestBed.createComponent(Projects);
    await fixture.whenStable();
    return fixture;
  }
  const host = (f: ComponentFixture<Projects>): HTMLElement => f.nativeElement;
  const cards = (f: ComponentFixture<Projects>) => [
    ...host(f).querySelectorAll<HTMLElement>('.deck > .pj'),
  ];
  const inner = (card: HTMLElement) => card.querySelector<HTMLElement>(':scope > .pj-in')!;
  const texts = (root: Element, selector: string) =>
    [...root.querySelectorAll(selector)].map((el) => el.textContent);
  /** transform e filter do miolo de cada cartão. */
  const looks = (f: ComponentFixture<Projects>) =>
    cards(f).map((card) => [inner(card).style.transform, inner(card).style.filter]);

  /** Cartões de 560 px: o 1º preso no topo, o 2º cobrindo metade dele e o 3º encostando no 2º. Depois rola. */
  async function stackHalfway(f: ComponentFixture<Projects>) {
    const tops = ['84', '364', '924'];
    cards(f).forEach((card, i) => Object.assign(card.dataset, { top: tops[i], height: '560' }));
    window.dispatchEvent(new Event('scroll'));
    raf.frame();
    await f.whenStable();
  }

  it('mostra o cabeçalho e os três cartões na ordem, cada um com a sua cor fixa', async () => {
    const f = await render();
    const header = host(f).querySelector('header.sec')!;
    expect([texts(header, '.eyebrow'), texts(header, 'h2'), texts(header, 'p')]).toEqual([
      ['Projetos'],
      ['Trabalhos selecionados'],
      ['Três projetos, três formas de organizar um sistema.'],
    ]);
    const all = cards(f);
    expect(all.map((card) => card.className.split(' ').slice(0, 2))).toEqual([
      ['pj', 'purple'],
      ['pj', 'celadon'],
      ['pj', 'orchid'],
    ]);
    expect(all.map((card) => card.style.getPropertyValue('--i'))).toEqual(['0', '1', '2']);
    expect(
      all.map((card) => [
        card.querySelector('h3')?.textContent,
        card.querySelector('h3 em')?.textContent,
      ]),
    ).toEqual([
      ['ProcessaVideo', 'Video'],
      ['SlimeGoals', 'Goals'],
      ['Controle de pedidos', 'pedidos'],
    ]);
    expect(all.map((card) => card.querySelector('.lb')?.textContent)).toEqual([
      'Hackathon FIAP · equipe de 5 · três repositórios',
      'Projeto pessoal · em desenvolvimento',
      'Tech Challenge FIAP · em equipe',
    ]);
  });

  it('em /en, título, decisões e rótulos dos links saem em inglês; nomes de produto ficam iguais', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LANG, useValue: 'en' }] });
    const all = cards(await render());
    expect(all.map((card) => [texts(card, 'h3')[0], texts(card, 'h3 em')[0]])).toEqual([
      ['ProcessaVideo', 'Video'],
      ['SlimeGoals', 'Goals'],
      ['Order management', 'management'],
    ]);
    expect(texts(all[0], 'dl.dec dd')).toEqual([
      'SQS queue',
      'Lambda + auto scaling',
      'Cognito + WAF',
      'DynamoDB',
    ]);
    expect(all.map((card) => texts(card, '.pj-links a'))).toEqual([
      ['API', 'Lambda', 'Infra', 'Video'],
      ['Repository'],
      ['Repository'],
    ]);
  });

  it('só o ProcessaVideo lista requisito → decisão', async () => {
    const [processa, ...others] = cards(await render());
    expect(
      [...processa.querySelectorAll('dl.dec > div')].map((row) => [
        texts(row, 'dt')[0],
        texts(row, 'dd')[0],
      ]),
    ).toEqual([
      ['Não perder pedidos em pico', 'fila SQS'],
      ['Vários vídeos ao mesmo tempo', 'Lambda + auto scaling'],
      ['Acesso protegido', 'Cognito + WAF'],
      ['Status por usuário', 'DynamoDB'],
    ]);
    expect(others.map((card) => card.querySelector('dl'))).toEqual([null, null]);
  });

  it('cada cartão tem chips e links; o primeiro link é cheio, os outros .alt, e todos abrem em outra aba', async () => {
    const f = await render();
    const all = cards(f);
    expect(all.map((card) => texts(card, '.chips li'))).toEqual([
      ['.NET', 'DDD', 'Clean Architecture', 'SpecFlow', 'Python', 'Terraform', 'AWS'],
      ['.NET 10', 'Avalonia 12', 'MVVM', 'SQLite', 'Dapper', 'xUnit v3'],
      ['C# · .NET', 'DDD', 'Clean Architecture', 'MongoDB Atlas', 'Docker', 'Kubernetes'],
    ]);
    const links = all.map((card) =>
      [...card.querySelectorAll<HTMLAnchorElement>('.pj-links a')].map((a) => [
        a.textContent,
        a.getAttribute('href'),
        a.classList.contains('alt'),
      ]),
    );
    expect(links).toEqual([
      [
        ['API', 'https://github.com/GRUPO28/FIAP-ProcessaVideo-API', false],
        ['Lambda', 'https://github.com/GRUPO28/FIAP-ProcessaVideo-Lambda', true],
        ['Infra', 'https://github.com/GRUPO28/FIAP-ProcessaVideo-Infra', true],
        ['Vídeo', 'https://www.youtube.com/watch?v=4K4dPU7XRlw', true],
      ],
      [['Repositório', 'https://github.com/ALCM-bit/SlimeGoals', false]],
      [['Repositório', 'https://github.com/ALCM-bit/TechChalange_ControleDePedidos', false]],
    ]);
    const anchors = [...host(f).querySelectorAll('.pj-links a')];
    expect(
      new Set(anchors.map((a) => `${a.getAttribute('target')} ${a.getAttribute('rel')}`)),
    ).toEqual(new Set(['_blank noopener']));
  });

  it('cada cartão traz o seu diagrama e a legenda dele', async () => {
    const all = cards(await render());
    expect(all.map((card) => card.querySelector('figure.viz [role="img"]')?.classList[0])).toEqual([
      'pipe',
      'orbit',
      'mods',
    ]);
    expect(all.map((card) => texts(card, 'figure.viz > figcaption'))).toEqual([
      ['1 a 3 respondem na hora · 4 a 7 rodam em segundo plano'],
      ['arquitetura hexagonal · os adaptadores giram, o Core fica'],
      ['monólito modular · um pedido atravessa os quatro módulos'],
    ]);
  });

  it('no breakpoint do sticky, o cartão de trás encolhe e escurece conforme o próximo sobe', async () => {
    stubRects();
    const f = await render({ [DECK_QUERY]: true });
    await stackHalfway(f);
    expect(looks(f)).toEqual([
      ['scale(0.97)', 'brightness(0.75)'],
      ['scale(1)', 'brightness(1)'],
      ['', ''],
    ]);
  });

  it('ao sair do breakpoint, os cartões ficam sem transform e sem filter (e voltam ao entrar de novo)', async () => {
    stubRects();
    const f = await render({ [DECK_QUERY]: true });
    await stackHalfway(f);
    media!.set(DECK_QUERY, false);
    await f.whenStable();
    expect(looks(f)).toEqual([
      ['', ''],
      ['', ''],
      ['', ''],
    ]);
    media!.set(DECK_QUERY, true);
    await f.whenStable();
    expect(looks(f)[0]).toEqual(['scale(0.97)', 'brightness(0.75)']);
  });

  it('fora do breakpoint, rolar não mexe nos cartões', async () => {
    stubRects();
    const f = await render();
    await stackHalfway(f);
    expect(looks(f)).toEqual([
      ['', ''],
      ['', ''],
      ['', ''],
    ]);
  });

  it('com reduced motion, o deck não encolhe nem escurece', async () => {
    stubRects();
    const f = await render({ [DECK_QUERY]: true, [REDUCED_MOTION_QUERY]: true });
    await stackHalfway(f);
    expect(looks(f)).toEqual([
      ['', ''],
      ['', ''],
      ['', ''],
    ]);
  });

  it('abaixo da dobra, os cartões entram ao aparecer e o título sobe pela máscara', async () => {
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
      cards(f).map((card) => [card.classList.contains('rv'), card.classList.contains('pre')]),
    ).toEqual([
      [true, true],
      [true, true],
      [true, true],
    ]);
    expect(host(f).querySelector('header.sec')?.classList).toContain('pre');
  });

  it('é a seção "projetos" do scroll spy', async () => {
    const f = await render();
    io.enter(host(f).querySelector('section#projetos')!);
    expect(TestBed.inject(ScrollSpyService).active()).toBe('projetos');
  });

  it('no prerender, todo o texto está no HTML e nenhum cartão sai encolhido', async () => {
    const server = globalThis as { ngServerMode?: boolean };
    server.ngServerMode = true;
    try {
      TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
      const f = await render({ [DECK_QUERY]: true });
      expect(texts(host(f), 'h3')).toEqual(['ProcessaVideo', 'SlimeGoals', 'Controle de pedidos']);
      expect(texts(host(f), '.pipe text.t')).toHaveLength(7);
      expect(texts(host(f), '.sat b')).toEqual(['Avalonia UI', 'SQLite', 'Linux', 'Android']);
      expect(texts(host(f), '.mod b')).toHaveLength(5);
      expect(looks(f)).toEqual([
        ['', ''],
        ['', ''],
        ['', ''],
      ]);
    } finally {
      delete server.ngServerMode;
    }
  });
});
