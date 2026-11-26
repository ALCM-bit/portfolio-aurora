import { DOCUMENT } from '@angular/common';
import { afterNextRender, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import { InViewService } from '../core/in-view.service';
import { MotionService } from '../core/motion.service';

export type RevealMode = 'fade' | 'mask';

/**
 * Entrada ao rolar (DESIGN §5). Só no navegador e só abaixo da dobra: o elemento começa
 * escondido (`pre`) e aparece ao entrar na tela, com atraso em cascata de .09 s em ciclos de 3.
 * - `fade`: classes globais `.rv` / `.rv.pre` (sobe 34 px e aparece).
 * - `mask`: só `pre`; o CSS do componente anima (título que sobe por trás de uma máscara).
 * O HTML do prerender e o que está acima da dobra nunca ficam escondidos.
 */
@Directive({ selector: '[appReveal]' })
export class RevealDirective {
  readonly appReveal = input('fade', { transform: (mode: RevealMode | '') => mode || 'fade' });

  constructor() {
    const el: HTMLElement = inject(ElementRef).nativeElement;
    const inView = inject(InViewService);
    const motion = inject(MotionService);
    const root = inject(DOCUMENT).documentElement;
    const destroyRef = inject(DestroyRef);
    const index = inView.nextRevealIndex();

    afterNextRender({
      earlyRead: () => !motion.reduced() && inView.startsHidden(el),
      write: (hide) => {
        if (!hide) return false;
        // Sem transição ao esconder: o elemento some de uma vez, só aparece animado.
        root.classList.add('reveal-setup');
        if (this.appReveal() === 'fade') el.classList.add('rv');
        el.classList.add('pre');
        el.style.setProperty('--dl', `${(index % 3) * 0.09}s`);
        destroyRef.onDestroy(inView.once(el, () => el.classList.remove('pre')));
        return true;
      },
      read: (hid) => {
        if (!hid || !root.classList.contains('reveal-setup')) return;
        void el.offsetHeight; // aplica o estado escondido antes de devolver as transições
        root.classList.remove('reveal-setup');
      },
    });
  }
}
