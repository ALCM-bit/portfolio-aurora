import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject } from '@angular/core';

/**
 * Apoio das animações de entrada (reveal e count-up), só no navegador:
 * - diz se um elemento começa escondido: abaixo da dobra (`top > innerHeight × .92`) e com
 *   IntersectionObserver para avisar quando ele aparecer, como no protótipo;
 * - avisa uma única vez quando o elemento entra na tela (rootMargin '0px 0px -10% 0px');
 * - numera os reveals na ordem em que são criados (a ordem da página), para o atraso em cascata.
 */
@Injectable({ providedIn: 'root' })
export class InViewService {
  private readonly win = inject(DOCUMENT).defaultView;
  private readonly waiting = new Map<Element, () => void>();
  private observer?: IntersectionObserver;
  private revealCount = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.observer?.disconnect());
  }

  nextRevealIndex(): number {
    return this.revealCount++;
  }

  startsHidden(el: Element): boolean {
    if (typeof this.win?.IntersectionObserver !== 'function') return false;
    return el.getBoundingClientRect().top > this.win.innerHeight * 0.92;
  }

  /** Chama `cb` na primeira vez que `el` entra na tela. Devolve a função que cancela. */
  once(el: Element, cb: () => void): () => void {
    const observer = this.getObserver();
    if (!observer) {
      cb();
      return () => undefined;
    }
    this.waiting.set(el, cb);
    observer.observe(el);
    return () => {
      this.waiting.delete(el);
      observer.unobserve(el);
    };
  }

  private getObserver(): IntersectionObserver | undefined {
    if (this.observer || typeof this.win?.IntersectionObserver !== 'function') return this.observer;
    this.observer = new this.win.IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const cb = this.waiting.get(entry.target);
          this.waiting.delete(entry.target);
          this.observer?.unobserve(entry.target);
          cb?.();
        }
      },
      { rootMargin: '0px 0px -10% 0px' },
    );
    return this.observer;
  }
}
