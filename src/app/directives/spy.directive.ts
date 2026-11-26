import { afterNextRender, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import { ScrollSpyService } from '../core/scroll-spy.service';

/**
 * Registra a seção no scroll spy do menu. `appSpy="sobre"` acende o link de #sobre;
 * `appSpy` sem valor (hero, contato) apaga todos quando a seção está no meio da tela.
 */
@Directive({ selector: '[appSpy]' })
export class SpyDirective {
  readonly appSpy = input('');

  constructor() {
    const el: HTMLElement = inject(ElementRef).nativeElement;
    const spy = inject(ScrollSpyService);
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => destroyRef.onDestroy(spy.watch(el, () => this.appSpy() || null)));
  }
}
