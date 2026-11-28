import { TestBed } from '@angular/core/testing';
import { projects, type OrbitDiagram as OrbitData } from '../../content';
import { OrbitDiagram } from './orbit-diagram.component';

const orbit = projects.find((project) => project.diagram.kind === 'orbit')!.diagram as OrbitData;

describe('OrbitDiagram', () => {
  afterEach(() => TestBed.resetTestingModule());

  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(OrbitDiagram);
    fixture.componentRef.setInput('diagram', orbit);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.orbit')!;
  }

  it('é uma imagem com aria-label, com o Core no centro e os dois anéis', async () => {
    const el = await render();
    expect([el.getAttribute('role'), el.getAttribute('aria-label')]).toEqual([
      'img',
      'Arquitetura hexagonal: o Core no centro e quatro adaptadores em órbita',
    ]);
    const core = el.querySelector(':scope > .o-core')!;
    expect([core.firstChild?.textContent, core.querySelector('small')?.textContent]).toEqual([
      'Core',
      'domínio',
    ]);
    expect([...el.querySelectorAll(':scope > .o-ring')].map((ring) => ring.className)).toEqual([
      'o-ring',
      'o-ring r2',
    ]);
  });

  it('os quatro adaptadores ficam a 90° um do outro, na ordem do conteúdo', async () => {
    const sats = [...(await render()).querySelectorAll<HTMLElement>(':scope > .o-spin > .sat')];
    expect(sats.map((sat) => sat.querySelector('b')?.textContent)).toEqual([
      'Avalonia UI',
      'SQLite',
      'Linux',
      'Android',
    ]);
    expect(sats.map((sat) => sat.style.getPropertyValue('--a'))).toEqual([
      '0deg',
      '90deg',
      '180deg',
      '270deg',
    ]);
  });
});
