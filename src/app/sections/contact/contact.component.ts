import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { contact, profile } from '../../content';
import { LANG, sectionHref } from '../../core/lang';
import { RevealDirective } from '../../directives/reveal.directive';
import { SpyDirective } from '../../directives/spy.directive';
import { LocalizePipe } from '../../shared/localize.pipe';
import { ContactForm } from './contact-form.component';

/** Por quanto tempo o botão mostra "copiado!" ou "selecionado" antes de voltar a "copiar e-mail". */
export const COPY_FEEDBACK_MS = 1800;

/** Estado do botão de copiar: `idle` ou uma das chaves de resultado de `contact.copyButton`. */
type CopyState = 'idle' | 'done' | 'fallback';

/**
 * Contato (DESIGN §4.8): título, formulário (fase 1.3) e, ao lado, o e-mail com a pílula de copiar,
 * os links, o currículo, a marca d'água e o rodapé. Sem clipboard (http ou permissão negada), a pílula
 * seleciona o e-mail para o visitante copiar com o teclado.
 */
@Component({
  selector: 'app-contact',
  imports: [ContactForm, LocalizePipe, RevealDirective, SpyDirective],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.css',
})
export class Contact {
  protected readonly contact = contact;
  protected readonly profile = profile;
  protected readonly state = signal<CopyState>('idle');
  /** `/#topo` ou `/en#topo`, para não sair da página do idioma. */
  protected readonly toTop = sectionHref(inject(LANG), 'topo');

  private readonly mail = viewChild.required<ElementRef<HTMLElement>>('mail');
  private readonly document = inject(DOCUMENT);
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected copy(): void {
    const clipboard = this.document.defaultView?.navigator.clipboard;
    if (!clipboard) {
      this.select();
      return;
    }
    clipboard.writeText(profile.links.email).then(
      () => this.show('done'),
      () => this.select(),
    );
  }

  /** Seleciona o texto do e-mail na página. */
  private select(): void {
    const range = this.document.createRange();
    range.selectNodeContents(this.mail().nativeElement);
    const selection = this.document.getSelection();
    selection?.removeAllRanges();
    selection?.addRange(range);
    this.show('fallback');
  }

  /** Mostra o resultado por COPY_FEEDBACK_MS; um clique novo recomeça a contagem. */
  private show(state: Exclude<CopyState, 'idle'>): void {
    this.state.set(state);
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.state.set('idle'), COPY_FEEDBACK_MS);
  }
}
