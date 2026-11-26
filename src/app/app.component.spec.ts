import { TestBed } from '@angular/core/testing';
import { App } from './app.component';

describe('App', () => {
  it('monta a barra de progresso, o anel do cursor e o main da página', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('app-scroll-progress')).not.toBeNull();
    expect(root.querySelector('app-cursor-ring')).not.toBeNull();
    expect(root.querySelector('main#topo')).not.toBeNull();
  });
});
