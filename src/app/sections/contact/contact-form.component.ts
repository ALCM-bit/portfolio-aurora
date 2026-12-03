import {
  Component,
  ElementRef,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  FormField,
  FormRoot,
  form,
  maxLength,
  validateStandardSchema,
  type TreeValidationResult,
  type ValidationError,
} from '@angular/forms/signals';
import {
  CONTACT_LIMITS,
  contactFieldsSchema,
  type ContactField,
  type ContactFieldError,
} from '../../../../shared/contact.schema';
import { contact } from '../../content';
import type { LocalizedText } from '../../content/types';
import { CONTACT_SEND } from '../../core/contact-api';
import { LANG } from '../../core/lang';
import { TurnstileService } from '../../core/turnstile.service';
import { MagneticDirective } from '../../directives/magnetic.directive';
import { LocalizePipe, localize } from '../../shared/localize.pipe';

/** Ordem dos campos na página: o foco vai para o primeiro com erro. */
const FIELDS: readonly ContactField[] = ['name', 'email', 'company', 'message'];
const EMPTY = { name: '', email: '', company: '', message: '' };
const ERROR_KEYS: readonly string[] = ['required', 'too_short', 'too_long', 'invalid'];

/** Resultado mostrado abaixo do botão (e anunciado). */
type Outcome = 'idle' | 'success' | 'rateLimited' | 'failed';

/**
 * Formulário de contato (SPEC §6, DESIGN §4.8). Valida com o schema zod compartilhado via Signal Forms,
 * pede o token do Turnstile (que só carrega no primeiro foco) e manda para /api/contact.
 * No prerender o botão sai desabilitado: sem JavaScript, nada é enviado e o e-mail ao lado continua lá.
 */
@Component({
  selector: 'app-contact-form',
  imports: [FormField, FormRoot, LocalizePipe, MagneticDirective],
  templateUrl: './contact-form.component.html',
  styleUrl: './contact-form.component.css',
})
export class ContactForm {
  protected readonly text = contact.form;
  protected readonly limits = CONTACT_LIMITS;
  /** "Enviar mensagem" em duas linhas, como o "copiar e-mail" do protótipo. */
  protected readonly submitLines = localize(contact.form.submit, inject(LANG)).split(' ');

  private readonly send = inject(CONTACT_SEND);
  private readonly turnstile = inject(TurnstileService);
  private readonly honeypot = viewChild.required<ElementRef<HTMLInputElement>>('honeypot');
  private readonly widget = viewChild.required<ElementRef<HTMLElement>>('widget');
  private turnstileStarted = false;

  private readonly model = signal({ ...EMPTY });
  protected readonly f = form(
    this.model,
    (path) => {
      validateStandardSchema(path, contactFieldsSchema);
      // Os mesmos máximos do schema; o Signal Forms põe o atributo maxlength em cada campo.
      for (const field of FIELDS) maxLength(path[field], CONTACT_LIMITS[field].max);
    },
    {
      submission: {
        action: () => this.deliver(),
        onInvalid: () => this.focusFirstError(),
      },
    },
  );

  /** Só no navegador, depois da primeira renderização. */
  protected readonly ready = signal(false);
  protected readonly outcome = signal<Outcome>('idle');
  protected readonly messageLength = computed(() => this.model().message.length);
  protected readonly outcomeText = computed(() => {
    const outcome = this.outcome();
    return outcome === 'idle' ? null : this.text[outcome];
  });

  constructor() {
    afterNextRender(() => this.ready.set(true));
  }

  /** Chave do erro a mostrar no campo, só depois de tocado (sair do campo ou tentar enviar). */
  protected errorKey(field: ContactField): ContactFieldError | null {
    const state = this.f[field]();
    if (!state.touched()) return null;
    const error = state.errors()[0];
    return error ? keyOf(error) : null;
  }

  /** Mensagem do erro do campo, ou null. */
  protected errorText(field: ContactField): LocalizedText | null {
    const key = this.errorKey(field);
    return key ? this.text.errors[field][key] : null;
  }

  /** O Turnstile só começa no primeiro foco dentro do formulário (a primeira carga não paga nada). */
  protected startTurnstile(): void {
    if (this.turnstileStarted) return;
    this.turnstileStarted = true;
    this.turnstile.attach(this.widget().nativeElement);
  }

  private async deliver(): Promise<TreeValidationResult> {
    this.outcome.set('idle');
    let token: string;
    try {
      token = await this.turnstile.token();
    } catch {
      this.outcome.set('failed');
      return undefined;
    }

    const result = await this.send({
      ...this.model(),
      website: this.honeypot().nativeElement.value,
      turnstileToken: token,
    });
    this.turnstile.reset();

    switch (result.kind) {
      case 'sent':
        this.outcome.set('success');
        this.f().reset({ ...EMPTY });
        this.honeypot().nativeElement.value = '';
        return undefined;
      case 'rate_limited':
        this.outcome.set('rateLimited');
        return undefined;
      case 'failed':
        this.outcome.set('failed');
        return undefined;
      case 'invalid': {
        const invalid = FIELDS.filter((field) => result.errors[field]);
        this.f[invalid[0]!]().focusBoundControl();
        return invalid.map((field) => ({ kind: result.errors[field]!, fieldTree: this.f[field] }));
      }
    }
  }

  private focusFirstError(): void {
    const field = FIELDS.find((name) => this.f[name]().invalid());
    if (field) this.f[field]().focusBoundControl();
  }
}

/**
 * Erro do schema (a chave vem na mensagem da issue), do `maxLength` do Signal Forms ou do servidor
 * (a chave é o `kind`).
 */
function keyOf(error: ValidationError): ContactFieldError {
  if (error.kind === 'maxLength') return 'too_long';
  const raw =
    error.kind === 'standardSchema'
      ? (error as ValidationError & { issue: { message: string } }).issue.message
      : error.kind;
  return ERROR_KEYS.includes(raw) ? (raw as ContactFieldError) : 'invalid';
}
