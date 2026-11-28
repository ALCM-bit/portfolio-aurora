import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FINE_POINTER_QUERY, REDUCED_MOTION_QUERY } from '../core/motion.service';
import { MagneticDirective } from './magnetic.directive';
import { installFakeMatchMedia, type FakeMedia } from '../../testing/fake-media';
import { stubRects } from '../../testing/fake-rect';

@Component({
  imports: [MagneticDirective],
  template: `<button appMagnetic data-left="100" data-top="50" data-width="200" data-height="100">
    Enviar
  </button>`,
})
class MagneticHost {}

describe('MagneticDirective', () => {
  let rects: { restore(): void };
  let media: FakeMedia | undefined;

  beforeEach(() => (rects = stubRects()));
  afterEach(() => {
    TestBed.resetTestingModule();
    rects.restore();
    media?.restore();
    media = undefined;
  });

  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(MagneticHost);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('button')!;
  }
  // Centro do botão em (200, 100); o ponteiro em (250, 120) está 50 px à direita e 20 px abaixo.
  const point = (el: HTMLElement) =>
    el.dispatchEvent(new MouseEvent('pointermove', { clientX: 250, clientY: 120, bubbles: true }));

  it('com mouse segue 32 % do deslocamento do ponteiro e volta ao sair', async () => {
    media = installFakeMatchMedia({ [FINE_POINTER_QUERY]: true });
    const button = await render();
    point(button);
    expect(button.style.transform).toMatch(/^translate\(16px,\s?6\.4px\)$/);
    button.dispatchEvent(new MouseEvent('pointerleave'));
    expect(button.style.transform).toBe('');
  });

  it('em tela de toque ou com reduced motion fica parado', async () => {
    media = installFakeMatchMedia({ [REDUCED_MOTION_QUERY]: true, [FINE_POINTER_QUERY]: true });
    const button = await render();
    point(button);
    expect(button.style.transform).toBe('');
  });
});
