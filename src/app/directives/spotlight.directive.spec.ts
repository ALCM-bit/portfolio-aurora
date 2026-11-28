import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FINE_POINTER_QUERY, REDUCED_MOTION_QUERY } from '../core/motion.service';
import { SpotlightDirective } from './spotlight.directive';
import { installFakeMatchMedia, type FakeMedia } from '../../testing/fake-media';
import { stubRects } from '../../testing/fake-rect';

@Component({
  imports: [SpotlightDirective],
  template: `<div
    appSpotlight
    data-left="100"
    data-top="50"
    data-width="300"
    data-height="200"
  ></div>`,
})
class SpotlightHost {}

describe('SpotlightDirective', () => {
  let rects: { restore(): void };
  let media: FakeMedia | undefined;

  beforeEach(() => (rects = stubRects()));
  afterEach(() => {
    TestBed.resetTestingModule();
    rects.restore();
    media?.restore();
    media = undefined;
  });

  async function moveOver(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(SpotlightHost);
    await fixture.whenStable();
    const card = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('div')!;
    card.dispatchEvent(new MouseEvent('pointermove', { clientX: 150, clientY: 70, bubbles: true }));
    return card;
  }

  it('com mouse grava a posição do ponteiro dentro do cartão em --mx e --my', async () => {
    media = installFakeMatchMedia({ [FINE_POINTER_QUERY]: true });
    const card = await moveOver();
    expect(card.style.getPropertyValue('--mx')).toBe('50px');
    expect(card.style.getPropertyValue('--my')).toBe('20px');
  });

  it('em tela de toque não faz nada', async () => {
    const card = await moveOver();
    expect(card.style.getPropertyValue('--mx')).toBe('');
  });

  it('com reduced motion não faz nada', async () => {
    media = installFakeMatchMedia({ [FINE_POINTER_QUERY]: true, [REDUCED_MOTION_QUERY]: true });
    const card = await moveOver();
    expect(card.style.getPropertyValue('--mx')).toBe('');
  });
});
