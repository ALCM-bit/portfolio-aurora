import { DOCUMENT } from '@angular/common';
import { afterNextRender, Component, DestroyRef, ElementRef, inject } from '@angular/core';
import { MotionService } from '../../core/motion.service';
import { ScrollService } from '../../core/scroll.service';

/**
 * Anel que segue o ponteiro com atraso (lerp .18 por quadro) e cresce sobre links e botões.
 * Só com mouse e sem reduced motion. Sai do laço de quadros quando alcança o ponteiro.
 */
@Component({
  selector: 'app-cursor-ring',
  template: '',
  styleUrl: './cursor-ring.component.css',
  host: { 'aria-hidden': 'true' },
})
export class CursorRing {
  constructor() {
    const ring: HTMLElement = inject(ElementRef).nativeElement;
    const doc = inject(DOCUMENT);
    const motion = inject(MotionService);
    const scroll = inject(ScrollService);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (!motion.finePointer() || motion.reduced()) return;
      const win = doc.defaultView!;
      const pos = { x: 0, y: 0, tx: 0, ty: 0 };
      let stopFrames: (() => void) | undefined;

      const follow = () => {
        pos.x += (pos.tx - pos.x) * 0.18;
        pos.y += (pos.ty - pos.y) * 0.18;
        if (Math.abs(pos.tx - pos.x) < 0.1 && Math.abs(pos.ty - pos.y) < 0.1) {
          pos.x = pos.tx;
          pos.y = pos.ty;
          stopFrames?.();
          stopFrames = undefined;
        }
        ring.style.transform = `translate3d(${pos.x}px,${pos.y}px,0)`;
      };
      const move = (event: PointerEvent) => {
        pos.tx = event.clientX;
        pos.ty = event.clientY;
        ring.classList.add('on');
        stopFrames ??= scroll.onFrame(follow);
      };
      const leave = () => ring.classList.remove('on');
      const over = (event: PointerEvent) => {
        const target = event.target instanceof Element ? event.target : null;
        ring.classList.toggle('big', !!target?.closest('a, button, .job-h'));
      };

      win.addEventListener('pointermove', move, { passive: true });
      doc.documentElement.addEventListener('pointerleave', leave);
      doc.addEventListener('pointerover', over, { passive: true });
      destroyRef.onDestroy(() => {
        win.removeEventListener('pointermove', move);
        doc.documentElement.removeEventListener('pointerleave', leave);
        doc.removeEventListener('pointerover', over);
        stopFrames?.();
      });
    });
  }
}
