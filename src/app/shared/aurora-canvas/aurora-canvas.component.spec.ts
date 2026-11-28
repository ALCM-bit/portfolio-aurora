import { Component, PLATFORM_ID } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { REDUCED_MOTION_QUERY } from '../../core/motion.service';
import { ThemeService } from '../../core/theme.service';
import { installFakeCanvas, type FakeCanvas } from '../../../testing/fake-canvas';
import {
  installFakeIntersectionObserver,
  type FakeIntersection,
} from '../../../testing/fake-intersection-observer';
import { installFakeMatchMedia, type FakeMedia } from '../../../testing/fake-media';
import { installFakeRaf, type FakeRaf } from '../../../testing/fake-raf';
import { stubRects } from '../../../testing/fake-rect';
import { AURORA_BLOBS } from './aurora';
import { AuroraCanvas } from './aurora-canvas.component';

@Component({
  imports: [AuroraCanvas],
  template: `<section id="area" data-width="200" data-height="100"><app-aurora-canvas /></section>`,
})
class Host {}

describe('AuroraCanvas', () => {
  let fake: FakeCanvas;
  let raf: FakeRaf;
  let io: FakeIntersection;
  let media: FakeMedia | undefined;
  let rects: { restore(): void };

  beforeEach(() => {
    fake = installFakeCanvas();
    raf = installFakeRaf();
    io = installFakeIntersectionObserver();
    rects = stubRects();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    fake.restore();
    raf.restore();
    io.restore();
    rects.restore();
    media?.restore();
    media = undefined;
    document.documentElement.removeAttribute('data-theme');
    localStorage.clear();
  });

  async function render(): Promise<ComponentFixture<Host>> {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    return fixture;
  }
  const hostOf = (f: ComponentFixture<Host>): HTMLElement =>
    f.nativeElement.querySelector('app-aurora-canvas');
  const canvasOf = (f: ComponentFixture<Host>): HTMLCanvasElement =>
    f.nativeElement.querySelector('app-aurora-canvas canvas');

  it('nada roda no servidor: o canvas vai no HTML, mas ninguém desenha nem observa', async () => {
    // O prerender roda com ngServerMode = true (é isso que desliga o afterNextRender) e PLATFORM_ID 'server'.
    const server = globalThis as { ngServerMode?: boolean };
    server.ngServerMode = true;
    try {
      TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
      const f = await render();
      expect(canvasOf(f).width).toBe(160);
      expect(canvasOf(f).height).toBe(100);
      expect(hostOf(f).getAttribute('aria-hidden')).toBe('true');
      expect(io.observing(hostOf(f))).toBe(false);
      // O Angular também pede quadros (agenda a detecção de mudanças), então conta o que só a aurora faria.
      raf.frame(16);
      expect(fake.contextRequests()).toBe(0);
    } finally {
      delete server.ngServerMode;
    }
  });

  it('desenha o quadro de t = 9000 e anima, no relógio t + 9000, só enquanto está na tela', async () => {
    const f = await render();
    const canvas = canvasOf(f);
    expect(fake.frames(canvas)).toHaveLength(1);
    expect(raf.pending()).toBe(0);

    io.enter(hostOf(f));
    raf.frame(16);
    expect(fake.frames(canvas)).toHaveLength(2);
    const b = AURORA_BLOBS[0];
    expect(fake.gradients(canvas).at(-4)!.x).toBeCloseTo(
      (b.px + Math.sin(9016 * b.sx + b.o) * b.ax) * 160,
    );

    io.leave(hostOf(f));
    expect(raf.pending()).toBe(0);
    raf.frame(16);
    expect(fake.frames(canvas)).toHaveLength(2);

    io.enter(hostOf(f));
    expect(raf.pending()).toBe(1);
  });

  it('com reduced motion, fica no quadro estático: sem laço e sem observar a tela', async () => {
    media = installFakeMatchMedia({ [REDUCED_MOTION_QUERY]: true });
    const f = await render();
    expect(fake.frames(canvasOf(f))).toHaveLength(1);
    expect(io.observing(hostOf(f))).toBe(false);
    raf.frame(16);
    raf.frame(16);
    expect(fake.frames(canvasOf(f))).toHaveLength(1);
  });

  it('redesenha com a outra paleta quando o tema muda', async () => {
    media = installFakeMatchMedia({ [REDUCED_MOTION_QUERY]: true });
    const f = await render();
    expect(fake.lastFrame(canvasOf(f))[0]).toBe('source-over #170A18');

    TestBed.inject(ThemeService).toggle();
    await f.whenStable();
    expect(fake.frames(canvasOf(f))).toHaveLength(2);
    expect(fake.lastFrame(canvasOf(f))[0]).toBe('source-over #FBDAF7');
  });

  it('o ponteiro sobre a área acende um brilho; ao sair, apaga', async () => {
    const f = await render();
    const area: HTMLElement = f.nativeElement.querySelector('#area');
    io.enter(hostOf(f));

    area.dispatchEvent(new MouseEvent('pointermove', { clientX: 200, clientY: 100 }));
    raf.frame();
    expect(fake.lastFrame(canvasOf(f))).toHaveLength(6);

    area.dispatchEvent(new MouseEvent('pointerleave'));
    raf.frame();
    expect(fake.lastFrame(canvasOf(f))).toHaveLength(5);
  });
});
