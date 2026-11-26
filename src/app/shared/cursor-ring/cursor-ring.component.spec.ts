import { TestBed } from '@angular/core/testing';
import { FINE_POINTER_QUERY, REDUCED_MOTION_QUERY } from '../../core/motion.service';
import { CursorRing } from './cursor-ring.component';
import { installFakeMatchMedia, type FakeMedia } from '../../../testing/fake-media';
import { installFakeRaf, type FakeRaf } from '../../../testing/fake-raf';

describe('CursorRing', () => {
  let raf: FakeRaf;
  let media: FakeMedia | undefined;
  const pointAt = (x: number, y: number) =>
    window.dispatchEvent(new MouseEvent('pointermove', { clientX: x, clientY: y }));

  beforeEach(() => (raf = installFakeRaf()));
  afterEach(() => {
    TestBed.resetTestingModule();
    raf.restore();
    media?.restore();
    media = undefined;
  });

  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(CursorRing);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  it('com mouse aparece e segue o ponteiro com atraso (.18 por quadro)', async () => {
    media = installFakeMatchMedia({ [FINE_POINTER_QUERY]: true });
    const ring = await render();
    expect(ring.getAttribute('aria-hidden')).toBe('true');
    expect(ring.classList.contains('on')).toBe(false);

    pointAt(100, 50);
    expect(ring.classList.contains('on')).toBe(true);
    raf.frame();
    expect(ring.style.transform).toMatch(/^translate3d\(18px,\s?9px,\s?0(px)?\)$/);

    document.documentElement.dispatchEvent(new MouseEvent('pointerleave'));
    expect(ring.classList.contains('on')).toBe(false);
  });

  it('cresce sobre links e botões', async () => {
    media = installFakeMatchMedia({ [FINE_POINTER_QUERY]: true });
    const ring = await render();
    const link = document.body.appendChild(document.createElement('a'));
    link.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
    expect(ring.classList.contains('big')).toBe(true);
    document.body.dispatchEvent(new MouseEvent('pointerover', { bubbles: true }));
    expect(ring.classList.contains('big')).toBe(false);
    link.remove();
  });

  it('para de pedir quadros quando alcança o ponteiro', async () => {
    media = installFakeMatchMedia({ [FINE_POINTER_QUERY]: true });
    await render();
    pointAt(100, 50);
    for (let i = 0; i < 60; i++) raf.frame();
    expect(raf.pending()).toBe(0);
    pointAt(300, 200);
    expect(raf.pending()).toBe(1);
  });

  it('em tela de toque ou com reduced motion não aparece', async () => {
    media = installFakeMatchMedia({ [FINE_POINTER_QUERY]: true, [REDUCED_MOTION_QUERY]: true });
    const ring = await render();
    pointAt(100, 50);
    expect(ring.classList.contains('on')).toBe(false);
    expect(raf.pending()).toBe(0);
  });
});
