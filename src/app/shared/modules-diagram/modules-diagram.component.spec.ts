import { TestBed } from '@angular/core/testing';
import { projects, type ModulesDiagram as ModulesData } from '../../content';
import { LANG } from '../../core/lang';
import { ModulesDiagram } from './modules-diagram.component';

const modules = projects.find((project) => project.diagram.kind === 'modules')!
  .diagram as ModulesData;

describe('ModulesDiagram', () => {
  afterEach(() => TestBed.resetTestingModule());

  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(ModulesDiagram);
    fixture.componentRef.setInput('diagram', modules);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.mods')!;
  }
  const cells = (el: HTMLElement) => [...el.querySelectorAll<HTMLElement>(':scope > .mod')];

  it('é uma imagem com aria-label que conta o caminho do pedido', async () => {
    const el = await render();
    expect([el.getAttribute('role'), el.getAttribute('aria-label')]).toEqual([
      'img',
      'Um pedido passa por quatro módulos: clientes, produtos, pedidos e checkout, e termina com a confirmação de pagamento',
    ]);
  });

  it('os quatro módulos, numerados, acendem um a cada 1,2 s, e o webhook do pagamento por último', async () => {
    const all = cells(await render());
    expect(
      all.map((cell) => [
        cell.querySelector('small')?.textContent,
        cell.querySelector('b')?.textContent,
      ]),
    ).toEqual([
      ['módulo 1', 'Clientes'],
      ['módulo 2', 'Produtos'],
      ['módulo 3', 'Pedidos'],
      ['módulo 4', 'Checkout'],
      ['pago ✓', 'webhook Mercado Pago'],
    ]);
    expect(all.map((cell) => cell.style.getPropertyValue('--d'))).toEqual([
      '0s',
      '1.2s',
      '2.4s',
      '3.6s',
      '4.8s',
    ]);
    expect(all.map((cell) => cell.classList.contains('paid'))).toEqual([
      false,
      false,
      false,
      false,
      true,
    ]);
    // No webhook, o nome vem antes do status (como no protótipo).
    expect([...all[4].children].map((child) => child.tagName)).toEqual(['B', 'SMALL']);
  });

  it('em /en, módulos e webhook do pagamento saem em inglês', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LANG, useValue: 'en' }] });
    const all = cells(await render());
    expect(
      all.map((cell) => [
        cell.querySelector('small')?.textContent,
        cell.querySelector('b')?.textContent,
      ]),
    ).toEqual([
      ['module 1', 'Customers'],
      ['module 2', 'Products'],
      ['module 3', 'Orders'],
      ['module 4', 'Checkout'],
      ['paid ✓', 'Mercado Pago webhook'],
    ]);
  });
});
