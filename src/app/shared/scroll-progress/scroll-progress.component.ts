import { DOCUMENT } from '@angular/common';
import { afterNextRender, Component, DestroyRef, ElementRef, inject } from '@angular/core';
import { ScrollService } from '../../core/scroll.service';

/** Barra fina no topo que acompanha a rolagem da página (decorativa). */
@Component({
  selector: 'app-scroll-progress',
  template: '',
  styleUrl: './scroll-progress.component.css',
  host: { 'aria-hidden': 'true' },
})
export class ScrollProgress {
  constructor() {
    const bar: HTMLElement = inject(ElementRef).nativeElement;
    const doc = inject(DOCUMENT);
    const scroll = inject(ScrollService);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const win = doc.defaultView!;
      const update = () => {
        const max = doc.documentElement.scrollHeight - win.innerHeight;
        bar.style.transform = `scaleX(${max > 0 ? win.scrollY / max : 0})`;
      };
      update();
      destroyRef.onDestroy(scroll.onScroll(update));
    });
  }
}
