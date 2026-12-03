import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { injectIsBrowser } from './browser';
import { LANG } from './lang';
import { TURNSTILE_SITE_KEY } from './turnstile-site-key';

export const TURNSTILE_SCRIPT =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
/** Quanto o envio espera pelo token antes de desistir (script bloqueado, rede lenta). */
export const TOKEN_TIMEOUT_MS = 10_000;

/** O pedaço da API do Turnstile que o site usa. */
interface TurnstileApi {
  render(container: HTMLElement, options: Record<string, unknown>): string | undefined;
  reset(widgetId: string): void;
}

interface Waiter {
  resolve(token: string): void;
  reject(error: Error): void;
}

/**
 * Widget do Cloudflare Turnstile, invisível na maior parte das vezes (`interaction-only`).
 * O script só carrega no primeiro `attach`, que o formulário chama no primeiro foco: a primeira
 * carga da página não paga nada. No prerender, não faz nada.
 */
@Injectable({ providedIn: 'root' })
export class TurnstileService {
  private readonly document = inject(DOCUMENT);
  private readonly isBrowser = injectIsBrowser();
  private readonly lang = inject(LANG);
  private attached = false;
  private unavailable = false;
  private widgetId?: string;
  private current: string | null = null;
  private waiters: Waiter[] = [];

  attach(container: HTMLElement): void {
    if (!this.isBrowser || this.attached) return;
    this.attached = true;
    const script = this.document.createElement('script');
    script.src = TURNSTILE_SCRIPT;
    script.async = true;
    script.addEventListener('load', () => this.render(container));
    script.addEventListener('error', () => {
      this.unavailable = true;
      this.fail('o script do Turnstile não carregou');
    });
    this.document.head.appendChild(script);
  }

  /** O token atual, ou o próximo que chegar; rejeita depois de `timeoutMs` ou se o widget falhar. */
  token(timeoutMs = TOKEN_TIMEOUT_MS): Promise<string> {
    if (this.current) return Promise.resolve(this.current);
    if (this.unavailable) return Promise.reject(new Error('Turnstile indisponível'));
    return new Promise<string>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.waiters = this.waiters.filter((w) => w !== waiter);
        reject(new Error('o token do Turnstile não chegou a tempo'));
      }, timeoutMs);
      const waiter: Waiter = {
        resolve: (token) => {
          clearTimeout(timer);
          resolve(token);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      };
      this.waiters.push(waiter);
    });
  }

  /** O token é de uso único: depois de cada envio, descarta e pede outro. */
  reset(): void {
    this.current = null;
    const api = this.api();
    if (api && this.widgetId !== undefined) api.reset(this.widgetId);
  }

  private render(container: HTMLElement): void {
    const api = this.api();
    if (!api) {
      this.unavailable = true;
      this.fail('o script do Turnstile carregou sem a API');
      return;
    }
    this.widgetId = api.render(container, {
      sitekey: TURNSTILE_SITE_KEY,
      appearance: 'interaction-only',
      language: this.lang === 'en' ? 'en' : 'pt-br',
      'refresh-expired': 'auto',
      callback: (token: string) => {
        this.current = token;
        const waiters = this.waiters;
        this.waiters = [];
        for (const waiter of waiters) waiter.resolve(token);
      },
      'expired-callback': () => (this.current = null),
      'error-callback': () => this.fail('o widget do Turnstile falhou'),
    });
  }

  private fail(reason: string): void {
    this.current = null;
    const waiters = this.waiters;
    this.waiters = [];
    for (const waiter of waiters) waiter.reject(new Error(reason));
  }

  private api(): TurnstileApi | undefined {
    return (this.document.defaultView as { turnstile?: TurnstileApi } | null)?.turnstile;
  }
}
