import { DOCUMENT } from '@angular/common';
import { Component, DestroyRef, ElementRef, inject, signal, viewChild } from '@angular/core';
import { contact, profile } from '../../content';
import { MagneticDirective } from '../../directives/magnetic.directive';
import { RevealDirective } from '../../directives/reveal.directive';
import { SpyDirective } from '../../directives/spy.directive';
import { LocalizePipe, localize } from '../../shared/localize.pipe';

/** Por quanto tempo o botão mostra "copiado!" ou "selecionado" antes de voltar a "copiar e-mail". */
export const COPY_FEEDBACK_MS = 1800;

/** Estado do botão de copiar; cada um é uma chave de `contact.copyButton`. */
type CopyState = keyof typeof contact.copyButton;

/**
 * Contato (DESIGN §4.8, fase 1.2: sem o formulário): título, botão magnético que copia o e-mail,
 * links, currículo, marca d'água e rodapé. Sem clipboard (http ou permissão negada), o botão
 * seleciona o e-mail para o visitante copiar com o teclado.
 */
@Component({
  selector: 'app-contact',
  imports: [LocalizePipe, MagneticDirective, RevealDirective, SpyDirective],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.css',
})
export class Contact {
  protected readonly contact = contact;
  protected readonly profile = profile;
  /** "copiar e-mail" em duas linhas, quebrando nos espaços, como o <br> do protótipo. */
  protected readonly idleLines = localize(contact.copyButton.idle).split(' ');
  protected readonly state = signal<CopyState>('idle');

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
