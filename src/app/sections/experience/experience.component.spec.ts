import { PLATFORM_ID } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { ScrollSpyService } from '../../core/scroll-spy.service';
import {
  installFakeIntersectionObserver,
  type FakeIntersection,
} from '../../../testing/fake-intersection-observer';
import { Experience } from './experience.component';

describe('Experience', () => {
  let io: FakeIntersection;

  beforeEach(() => (io = installFakeIntersectionObserver()));

  afterEach(() => {
    TestBed.resetTestingModule();
    io.restore();
    vi.restoreAllMocks();
  });

  async function render(): Promise<ComponentFixture<Experience>> {
    const fixture = TestBed.createComponent(Experience);
    await fixture.whenStable();
    return fixture;
  }
  const host = (f: ComponentFixture<Experience>): HTMLElement => f.nativeElement;
  const jobs = (f: ComponentFixture<Experience>) => [
    ...host(f).querySelectorAll<HTMLElement>('.xp > .job'),
  ];
  const button = (job: HTMLElement) => job.querySelector<HTMLButtonElement>('button.job-h')!;
  const texts = (f: ComponentFixture<Experience>, selector: string) =>
    [...host(f).querySelectorAll(selector)].map((el) => el.textContent);
  async function click(f: ComponentFixture<Experience>, job: HTMLElement) {
    button(job).click();
    await f.whenStable();
  }

  it('MXM começa aberta e PGFN fechada; cada botão controla o próprio painel', async () => {
    const f = await render();
    const all = jobs(f);
    expect(all.map((job) => job.classList.contains('open'))).toEqual([true, false]);
    expect(all.map((job) => button(job).getAttribute('aria-expanded'))).toEqual(['true', 'false']);
    const controls = all.map((job) => button(job).getAttribute('aria-controls'));
    expect(all.map((job) => job.querySelector('.job-b')?.id)).toEqual(controls);
    expect(new Set(controls).size).toBe(2);
    expect(all.map((job) => job.querySelector('.plus')?.getAttribute('aria-hidden'))).toEqual([
      'true',
      'true',
    ]);
  });

  it('o clique alterna aria-expanded e a classe open, um emprego de cada vez', async () => {
    const f = await render();
    const [mxm, pgfn] = jobs(f);
    await click(f, pgfn);
    expect([pgfn.classList.contains('open'), button(pgfn).getAttribute('aria-expanded')]).toEqual([
      true,
      'true',
    ]);
    expect(mxm.classList).toContain('open');
    await click(f, pgfn);
    expect([pgfn.classList.contains('open'), button(pgfn).getAttribute('aria-expanded')]).toEqual([
      false,
      'false',
    ]);
    await click(f, mxm);
    expect([mxm.classList.contains('open'), button(mxm).getAttribute('aria-expanded')]).toEqual([
      false,
      'false',
    ]);
  });

  it('no prerender, o título e o texto de todos os empregos estão no HTML, inclusive o fechado', async () => {
    const server = globalThis as { ngServerMode?: boolean };
    server.ngServerMode = true;
    try {
      TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
      const f = await render();
      expect(texts(f, 'h2')).toEqual(['Onde eu trabalhei']);
      expect(texts(f, '.when')).toEqual(['ago 2023 — agora', 'nov 2021 — set 2023']);
      expect(texts(f, '.co')).toEqual(['MXM Sistemas', 'PGFN']);
      expect(texts(f, '.ro')).toEqual([
        'Full Stack Developer Júnior',
        'Software Developer · Procuradoria-Geral da Fazenda Nacional',
      ]);
      expect(texts(f, '.job-b li b')).toEqual([
        'Modernização de legado',
        'Sustentação crítica',
        'Framework interna',
        'Distribuição automática',
        'Download seletivo',
        'Sistema de ponto',
      ]);
    } finally {
      delete server.ngServerMode;
    }
  });

  it('abaixo da dobra, os empregos entram ao aparecer', async () => {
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
      jobs(f).map((job) => [job.classList.contains('rv'), job.classList.contains('pre')]),
    ).toEqual([
      [true, true],
      [true, true],
    ]);
  });

  it('é a seção "experiencia" do scroll spy', async () => {
    const f = await render();
    io.enter(host(f).querySelector('section#experiencia')!);
    expect(TestBed.inject(ScrollSpyService).active()).toBe('experiencia');
  });
});
