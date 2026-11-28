import { TestBed } from '@angular/core/testing';
import { App } from './app.component';

/** Script que o @vercel/analytics coloca no <head> (data-sdkn="@vercel/analytics"). */
const analyticsScripts = () =>
  document.head.querySelectorAll('script[data-sdkn^="@vercel/analytics"]');

describe('App', () => {
  afterEach(() => {
    analyticsScripts().forEach((script) => script.remove());
    const win = window as { va?: unknown; vaq?: unknown; vam?: unknown };
    delete win.va;
    delete win.vaq;
    delete win.vam;
  });

  it('monta a barra de progresso, o anel do cursor e o main da página', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('app-scroll-progress')).not.toBeNull();
    expect(root.querySelector('app-cursor-ring')).not.toBeNull();
    expect(root.querySelector('main#topo')).not.toBeNull();
  });

  it('no navegador, depois da primeira renderização, carrega o Vercel Web Analytics uma vez', async () => {
    const fixture = TestBed.createComponent(App);
    expect(analyticsScripts()).toHaveLength(0);
    await fixture.whenStable();
    expect(analyticsScripts()).toHaveLength(1);
  });
});
