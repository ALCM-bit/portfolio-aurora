import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject, signal } from '@angular/core';

/**
 * Qual seção está no meio da tela (faixa entre 45 % e 50 % da altura), para o menu destacar o link.
 * Seções sem id (hero e contato) também contam: quando uma delas está no meio, nenhum link fica ativo.
 */
@Injectable({ providedIn: 'root' })
export class ScrollSpyService {
  private readonly win = inject(DOCUMENT).defaultView;
  private readonly sections = new Map<Element, () => string | null>();
  private readonly current = signal<string | null>(null);
  private observer?: IntersectionObserver;

  readonly active = this.current.asReadonly();

  constructor() {
    inject(DestroyRef).onDestroy(() => this.observer?.disconnect());
  }

  /** Só no navegador. Devolve a função que para de observar. */
  watch(el: Element, id: () => string | null): () => void {
    const observer = this.getObserver();
    if (!observer) return () => undefined;
    this.sections.set(el, id);
    observer.observe(el);
    return () => {
      this.sections.delete(el);
      observer.unobserve(el);
    };
  }

  private getObserver(): IntersectionObserver | undefined {
    if (this.observer || typeof this.win?.IntersectionObserver !== 'function') return this.observer;
    this.observer = new this.win.IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) this.current.set(this.sections.get(entry.target)?.() ?? null);
        }
      },
      { rootMargin: '-45% 0px -50% 0px' },
    );
    return this.observer;
  }
}
