import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { MotionService } from '../core/motion.service';

/**
 * Brilho que segue o ponteiro dentro do cartão: grava `--mx` e `--my` (px) para o
 * `radial-gradient` do `.card::before`. Só com mouse e sem reduced motion.
 */
@Directive({ selector: '[appSpotlight]' })
export class SpotlightDirective {
  constructor() {
    const el: HTMLElement = inject(ElementRef).nativeElement;
    const motion = inject(MotionService);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const move = (event: PointerEvent) => {
        if (!motion.finePointer() || motion.reduced()) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty('--mx', `${event.clientX - r.left}px`);
        el.style.setProperty('--my', `${event.clientY - r.top}px`);
      };
      el.addEventListener('pointermove', move, { passive: true });
      destroyRef.onDestroy(() => el.removeEventListener('pointermove', move));
    });
  }
}
