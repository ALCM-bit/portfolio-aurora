import { Component } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { REDUCED_MOTION_QUERY } from '../core/motion.service';
import { CountUpDirective } from './count-up.directive';
import {
  installFakeIntersectionObserver,
  type FakeIntersection,
} from '../../testing/fake-intersection-observer';
import { installFakeMatchMedia, type FakeMedia } from '../../testing/fake-media';
import { installFakeRaf, type FakeRaf } from '../../testing/fake-raf';
import { stubRects } from '../../testing/fake-rect';

@Component({
  imports: [CountUpDirective],
  template: `
    <b [appCountUp]="value" id="above" data-top="100"></b>
    <b [appCountUp]="value" id="below" data-top="2000"></b>
  `,
})
class CountUpHost {
  readonly value = '8–40';
}

describe('CountUpDirective', () => {
  let io: FakeIntersection;
  let raf: FakeRaf;
  let rects: { restore(): void };
  let media: FakeMedia | undefined;
  let fixture: ComponentFixture<CountUpHost>;

  beforeEach(() => {
    io = installFakeIntersectionObserver();
    raf = installFakeRaf();
    rects = stubRects();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    io.restore();
    raf.restore();
    rects.restore();
    media?.restore();
    media = undefined;
  });

  async function render(): Promise<HTMLElement> {
    fixture = TestBed.createComponent(CountUpHost);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }
  const byId = (root: HTMLElement, id: string) => root.querySelector<HTMLElement>(`#${id}`)!;

  it('acima da dobra mostra o valor final', async () => {
    expect(byId(await render(), 'above').textContent).toBe('8–40');
  });

  it('abaixo da dobra começa em zero e conta em 1300 ms ao entrar na tela', async () => {
    const el = byId(await render(), 'below');
    expect(el.textContent).toBe('0–0');
    raf.frame();
    await fixture.whenStable();
    expect(el.textContent).toBe('0–0');

    io.enter(el);
    raf.frame(16); // primeiro quadro marca o início
    raf.frame(650); // metade do tempo: easeOutQuart(.5) = .9375
    await fixture.whenStable();
    expect(el.textContent).toBe('8–38');

    raf.frame(650);
    await fixture.whenStable();
    expect(el.textContent).toBe('8–40');
  });

  it('com reduced motion mostra o valor final', async () => {
    media = installFakeMatchMedia({ [REDUCED_MOTION_QUERY]: true });
    expect(byId(await render(), 'below').textContent).toBe('8–40');
  });
});
