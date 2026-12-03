import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { t, type SectionHeading } from '../../content';
import {
  installFakeIntersectionObserver,
  type FakeIntersection,
} from '../../../testing/fake-intersection-observer';
import { SectionHeader } from './section-header.component';

const projects: SectionHeading = {
  eyebrow: t('Projetos', 'Projects'),
  title: [
    { text: t('Trabalhos ', 'Selected ') },
    { text: t('selecionados', 'work'), emphasis: true },
  ],
  intro: t(
    'Três projetos, três formas de organizar um sistema.',
    'Three projects, three ways to structure a system.',
  ),
};

describe('SectionHeader', () => {
  let io: FakeIntersection;

  beforeEach(() => (io = installFakeIntersectionObserver()));

  afterEach(() => {
    TestBed.resetTestingModule();
    io.restore();
    vi.restoreAllMocks();
  });

  async function render(heading: SectionHeading): Promise<ComponentFixture<SectionHeader>> {
    const fixture = TestBed.createComponent(SectionHeader);
    fixture.componentRef.setInput('heading', heading);
    await fixture.whenStable();
    return fixture;
  }
  const header = (f: ComponentFixture<SectionHeader>) =>
    (f.nativeElement as HTMLElement).querySelector<HTMLElement>('header.sec')!;

  it('mostra o rótulo, o título com a ênfase em <em> e a introdução', async () => {
    const el = header(await render(projects));
    expect(el.querySelector('.eyebrow')?.textContent).toBe('Projetos');
    expect(el.querySelector('h2 > span')?.textContent).toBe('Trabalhos selecionados');
    expect(el.querySelector('h2 em')?.textContent).toBe('selecionados');
    expect(el.querySelector(':scope > p')?.textContent).toBe(
      'Três projetos, três formas de organizar um sistema.',
    );
  });

  it('sem introdução, não há parágrafo', async () => {
    const el = header(await render({ ...projects, intro: undefined }));
    expect(el.querySelector('p')).toBeNull();
  });

  it('abaixo da dobra, o título sobe por trás da máscara (só pre, sem o fade .rv)', async () => {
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
    const el = header(await render(projects));
    expect([el.classList.contains('pre'), el.classList.contains('rv')]).toEqual([true, false]);
    io.enter(el);
    expect(el.classList).not.toContain('pre');
  });
});
