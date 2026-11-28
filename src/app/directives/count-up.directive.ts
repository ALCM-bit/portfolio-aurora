import {
  afterNextRender,
  computed,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { InViewService } from '../core/in-view.service';
import { easeOutQuart, countUpText } from '../core/motion-math';
import { MotionService } from '../core/motion.service';
import { ScrollService } from '../core/scroll.service';

/**
 * Escreve o valor no host (o prerender já sai com o número final). Abaixo da dobra, no navegador,
 * começa com zeros e conta até o valor em 1300 ms (easeOutQuart) quando entra na tela.
 * Prefixos e separadores ficam: '~6', '8–40', '50–100'.
 */
@Directive({ selector: '[appCountUp]', host: { '[textContent]': 'text()' } })
export class CountUpDirective {
  readonly appCountUp = input.required<string>();
  private readonly progress = signal(1);
  protected readonly text = computed(() => countUpText(this.appCountUp(), this.progress()));

  constructor() {
    const el: HTMLElement = inject(ElementRef).nativeElement;
    const inView = inject(InViewService);
    const motion = inject(MotionService);
    const scroll = inject(ScrollService);
    const destroyRef = inject(DestroyRef);

    afterNextRender({
      earlyRead: () => !motion.reduced() && inView.startsHidden(el),
      write: (hide) => {
        if (!hide) return;
        this.progress.set(0);
        let stopFrames: (() => void) | undefined;
        const stopWatching = inView.once(el, () => {
          let start: number | undefined;
          stopFrames = scroll.onFrame((t) => {
            start ??= t;
            const p = Math.min(1, (t - start) / 1300);
            this.progress.set(easeOutQuart(p));
            if (p === 1) stopFrames?.();
          });
        });
        destroyRef.onDestroy(() => {
          stopWatching();
          stopFrames?.();
        });
      },
    });
  }
}
