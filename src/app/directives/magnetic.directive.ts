import { afterNextRender, DestroyRef, Directive, ElementRef, inject } from '@angular/core';
import { MotionService } from '../core/motion.service';

/** Botão magnético: segue 32 % do deslocamento do ponteiro e volta ao sair. Só com mouse e sem reduced motion. */
@Directive({ selector: '[appMagnetic]' })
export class MagneticDirective {
  constructor() {
    const el: HTMLElement = inject(ElementRef).nativeElement;
    const motion = inject(MotionService);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const move = (event: PointerEvent) => {
        if (!motion.finePointer() || motion.reduced()) return;
        const r = el.getBoundingClientRect();
        const x = (event.clientX - r.left - r.width / 2) * 0.32;
        const y = (event.clientY - r.top - r.height / 2) * 0.32;
        el.style.transform = `translate(${x}px,${y}px)`;
      };
      const leave = () => (el.style.transform = '');
      el.addEventListener('pointermove', move, { passive: true });
      el.addEventListener('pointerleave', leave);
      destroyRef.onDestroy(() => {
        el.removeEventListener('pointermove', move);
        el.removeEventListener('pointerleave', leave);
      });
    });
  }
}
