import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject } from '@angular/core';

/**
 * Apoio das animações de entrada (reveal e count-up), só no navegador:
 * - diz se um elemento começa escondido: abaixo da dobra (`top > innerHeight × .92`) e com
 *   IntersectionObserver para avisar quando ele aparecer, como no protótipo;
 * - avisa uma única vez quando o elemento entra na tela (rootMargin '0px 0px -10% 0px');
 * - numera os reveals na ordem em que são criados (a ordem da página), para o atraso em cascata;
 * - avisa toda vez que um elemento entra ou sai da tela, para pausar o que não está à vista (aurora, faixas).
 */
@Injectable({ providedIn: 'root' })
export class InViewService {
  private readonly win = inject(DOCUMENT).defaultView;
  private readonly waiting = new Map<Element, () => void>();
  private readonly watching = new Map<Element, (visible: boolean) => void>();
  private observer?: IntersectionObserver;
  private visibility?: IntersectionObserver;
  private revealCount = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.observer?.disconnect();
      this.visibility?.disconnect();
    });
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

  /**
   * Chama `cb(true)` quando `el` entra na tela e `cb(false)` quando sai, sem margem.
   * Sem IntersectionObserver, chama `cb(true)` uma vez. Devolve a função que para de observar.
   */
  watch(el: Element, cb: (visible: boolean) => void): () => void {
    const observer = this.getVisibilityObserver();
    if (!observer) {
      cb(true);
      return () => undefined;
    }
    this.watching.set(el, cb);
    observer.observe(el);
    return () => {
      this.watching.delete(el);
      observer.unobserve(el);
    };
  }

  private getVisibilityObserver(): IntersectionObserver | undefined {
    if (this.visibility || typeof this.win?.IntersectionObserver !== 'function')
      return this.visibility;
    this.visibility = new this.win.IntersectionObserver((entries) => {
      for (const entry of entries) this.watching.get(entry.target)?.(entry.isIntersecting);
    });
    return this.visibility;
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
