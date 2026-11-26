import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { REDUCED_MOTION_QUERY } from './motion.service';
import { ScrollService } from './scroll.service';
import { installFakeMatchMedia, type FakeMedia } from '../../testing/fake-media';
import { installFakeRaf, type FakeRaf } from '../../testing/fake-raf';
import { setScrollY } from '../../testing/fake-rect';

describe('ScrollService', () => {
  let raf: FakeRaf;
  let media: FakeMedia | undefined;
  const scrollEvent = () => window.dispatchEvent(new Event('scroll'));

  beforeEach(() => {
    raf = installFakeRaf();
    setScrollY(0);
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    raf.restore();
    media?.restore();
    media = undefined;
    setScrollY(0);
  });

  it('no servidor não toca na janela', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const add = vi.spyOn(window, 'addEventListener');
    const scroll = TestBed.inject(ScrollService);
    scroll.onScroll(() => undefined);
    scroll.onFrame(() => undefined);
    expect(add.mock.calls.map(([type]) => type)).not.toContain('scroll');
    expect(raf.requested()).toBe(0);
    add.mockRestore();
  });

  it('onScroll junta vários eventos de rolagem em uma chamada por quadro', () => {
    const cb = vi.fn();
    TestBed.inject(ScrollService).onScroll(cb);
    scrollEvent();
    scrollEvent();
    scrollEvent();
    expect(cb).not.toHaveBeenCalled();
    raf.frame();
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('onScroll também roda com reduced motion e no resize', () => {
    media = installFakeMatchMedia({ [REDUCED_MOTION_QUERY]: true });
    const cb = vi.fn();
    TestBed.inject(ScrollService).onScroll(cb);
    window.dispatchEvent(new Event('resize'));
    raf.frame();
    expect(cb).toHaveBeenCalledTimes(1);
  });

  it('onFrame com reduced motion nunca chama o callback', () => {
    media = installFakeMatchMedia({ [REDUCED_MOTION_QUERY]: true });
    const cb = vi.fn();
    TestBed.inject(ScrollService).onFrame(cb);
    raf.frame();
    raf.frame();
    expect(cb).not.toHaveBeenCalled();
    expect(raf.requested()).toBe(0);
  });

  it('onFrame chama a cada quadro com o tempo, e cancelar o registro para o laço', () => {
    const cb = vi.fn();
    const stop = TestBed.inject(ScrollService).onFrame(cb);
    raf.frame(16);
    raf.frame(16);
    expect(cb.mock.calls).toEqual([[16], [32]]);
    stop();
    raf.frame();
    expect(cb).toHaveBeenCalledTimes(2);
    expect(raf.pending()).toBe(0);
  });

  it('um laço só, mesmo com vários registros', () => {
    const scroll = TestBed.inject(ScrollService);
    scroll.onFrame(() => undefined);
    scroll.onFrame(() => undefined);
    expect(raf.pending()).toBe(1);
  });

  it('velocity soma os deltas de scrollY e decai × .86 por quadro', () => {
    const scroll = TestBed.inject(ScrollService);
    scroll.onFrame(() => undefined);
    setScrollY(100);
    scrollEvent();
    setScrollY(60);
    scrollEvent();
    expect(scroll.velocity()).toBe(60);
    raf.frame();
    expect(scroll.velocity()).toBeCloseTo(60 * 0.86);
  });
});
