import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { REDUCED_MOTION_QUERY } from '../core/motion.service';
import { RevealDirective } from './reveal.directive';
import {
  installFakeIntersectionObserver,
  type FakeIntersection,
} from '../../testing/fake-intersection-observer';
import { installFakeMatchMedia, type FakeMedia } from '../../testing/fake-media';
import { stubRects } from '../../testing/fake-rect';

// Janela do jsdom com 768 px de altura: a dobra fica em 768 × .92 = 706,56 px.
@Component({
  imports: [RevealDirective],
  template: `
    <div appReveal id="above" data-top="100"></div>
    <div appReveal id="below" data-top="2000"></div>
    <header appReveal="mask" id="mask" data-top="2000"></header>
    <div appReveal="fade" id="fourth" data-top="2000"></div>
  `,
})
class RevealHost {}

describe('RevealDirective', () => {
  let io: FakeIntersection;
  let rects: { restore(): void };
  let media: FakeMedia | undefined;

  beforeEach(() => {
    io = installFakeIntersectionObserver();
    rects = stubRects();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    io.restore();
    rects.restore();
    media?.restore();
    media = undefined;
  });

  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(RevealHost);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }
  const byId = (root: HTMLElement, id: string) => root.querySelector<HTMLElement>(`#${id}`)!;

  it('acima da dobra não esconde nada', async () => {
    const el = byId(await render(), 'above');
    expect(el.className).toBe('');
    expect(io.observing(el)).toBe(false);
  });

  it('abaixo da dobra esconde com rv + pre e mostra ao entrar na tela', async () => {
    const el = byId(await render(), 'below');
    expect([...el.classList]).toEqual(['rv', 'pre']);
    expect(io.rootMarginOf(el)).toBe('0px 0px -10% 0px');
    io.enter(el);
    expect([...el.classList]).toEqual(['rv']);
    expect(io.observing(el)).toBe(false);
  });

  it('mask esconde só com pre (o CSS da seção cuida do resto)', async () => {
    const el = byId(await render(), 'mask');
    expect([...el.classList]).toEqual(['pre']);
  });

  it('atraso de .09 s em ciclos de 3, pela ordem na página', async () => {
    const root = await render();
    expect(byId(root, 'below').style.getPropertyValue('--dl')).toBe('0.09s');
    expect(byId(root, 'mask').style.getPropertyValue('--dl')).toBe('0.18s');
    expect(byId(root, 'fourth').style.getPropertyValue('--dl')).toBe('0s');
  });

  it('com reduced motion nunca esconde', async () => {
    media = installFakeMatchMedia({ [REDUCED_MOTION_QUERY]: true });
    const root = await render();
    expect(root.querySelectorAll('.pre').length).toBe(0);
  });

  it('não deixa a trava de transições no <html>', async () => {
    await render();
    expect(document.documentElement.classList.contains('reveal-setup')).toBe(false);
  });
});
