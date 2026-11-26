import { TestBed } from '@angular/core/testing';
import { ScrollProgress } from './scroll-progress.component';
import { installFakeRaf, type FakeRaf } from '../../../testing/fake-raf';
import { setScrollY } from '../../../testing/fake-rect';

describe('ScrollProgress', () => {
  let raf: FakeRaf;
  const root = document.documentElement as HTMLElement & { scrollHeight: number };

  beforeEach(() => {
    raf = installFakeRaf();
    setScrollY(0);
    // Página com 2768 px numa janela de 768 px: 2000 px de rolagem.
    Object.defineProperty(root, 'scrollHeight', { value: 2768, configurable: true });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    raf.restore();
    setScrollY(0);
    delete (root as Partial<typeof root>).scrollHeight;
  });

  it('é decorativa e acompanha a rolagem da página', async () => {
    const fixture = TestBed.createComponent(ScrollProgress);
    await fixture.whenStable();
    const bar = fixture.nativeElement as HTMLElement;
    expect(bar.getAttribute('aria-hidden')).toBe('true');
    expect(bar.style.transform).toBe('scaleX(0)');

    setScrollY(500);
    window.dispatchEvent(new Event('scroll'));
    raf.frame();
    expect(bar.style.transform).toBe('scaleX(0.25)');
  });
});
