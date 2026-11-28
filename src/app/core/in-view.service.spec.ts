import { TestBed } from '@angular/core/testing';
import { InViewService } from './in-view.service';
import {
  installFakeIntersectionObserver,
  type FakeIntersection,
} from '../../testing/fake-intersection-observer';

describe('InViewService.watch', () => {
  let io: FakeIntersection | undefined;

  afterEach(() => {
    TestBed.resetTestingModule();
    io?.restore();
    io = undefined;
  });

  it('avisa cada entrada e saída da tela, sem margem, até cancelar', () => {
    io = installFakeIntersectionObserver();
    const el = document.createElement('div');
    const seen: boolean[] = [];
    const stop = TestBed.inject(InViewService).watch(el, (visible) => seen.push(visible));
    expect(io.rootMarginOf(el)).toBe('0px');

    io.enter(el);
    io.leave(el);
    io.enter(el);
    expect(seen).toEqual([true, false, true]);

    stop();
    expect(io.observing(el)).toBe(false);
  });

  it('sem IntersectionObserver, trata o elemento como visível', () => {
    const seen: boolean[] = [];
    TestBed.inject(InViewService).watch(document.createElement('div'), (visible) =>
      seen.push(visible),
    );
    expect(seen).toEqual([true]);
  });
});
