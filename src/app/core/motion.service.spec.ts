import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { installFakeMatchMedia, FakeMedia } from '../../testing/fake-media';
import { FINE_POINTER_QUERY, MotionService, REDUCED_MOTION_QUERY } from './motion.service';

describe('MotionService', () => {
  let media: FakeMedia;

  beforeEach(() => {
    media = installFakeMatchMedia();
  });

  afterEach(() => media.restore());

  it('reflete prefers-reduced-motion e acompanha a mudança', () => {
    media.set(REDUCED_MOTION_QUERY, true);
    const service = TestBed.inject(MotionService);
    expect(service.reduced()).toBe(true);
    media.set(REDUCED_MOTION_QUERY, false);
    expect(service.reduced()).toBe(false);
  });

  it('reflete o ponteiro fino (mouse)', () => {
    media.set(FINE_POINTER_QUERY, true);
    expect(TestBed.inject(MotionService).finePointer()).toBe(true);
  });

  it('no servidor não consulta matchMedia e assume falso', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const spy = vi.spyOn(window, 'matchMedia');
    const service = TestBed.inject(MotionService);
    expect(service.reduced()).toBe(false);
    expect(service.finePointer()).toBe(false);
    expect(spy).not.toHaveBeenCalled();
  });
});
