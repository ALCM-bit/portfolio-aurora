import { DOCUMENT } from '@angular/common';
import { Injectable, computed, inject, signal } from '@angular/core';
import { injectMediaQuery } from './browser';

export type Theme = 'dark' | 'light';

/** Mesma chave usada pelo script inline do index.html. */
export const THEME_STORAGE_KEY = 'aurora-theme';
export const LIGHT_SCHEME_QUERY = '(prefers-color-scheme: light)';
/** Valores de --bg em cada tema (docs/DESIGN.md §1), usados no <meta name="theme-color">. */
export const THEME_COLORS: Record<Theme, string> = { dark: '#170A18', light: '#FBDAF7' };

function readChoice(doc: Document): Theme | null {
  const value = doc.documentElement.getAttribute('data-theme');
  return value === 'dark' || value === 'light' ? value : null;
}

/**
 * Tema da página. Sem escolha, segue o sistema; o escuro é o padrão.
 * A escolha inicial vem do atributo data-theme que o script inline aplica antes da primeira pintura.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly doc = inject(DOCUMENT);
  private readonly systemLight = injectMediaQuery(LIGHT_SCHEME_QUERY);
  private readonly chosen = signal<Theme | null>(readChoice(this.doc));

  readonly choice = this.chosen.asReadonly();
  readonly theme = computed<Theme>(() => this.chosen() ?? (this.systemLight() ? 'light' : 'dark'));

  toggle(): void {
    const next: Theme = this.theme() === 'dark' ? 'light' : 'dark';
    this.chosen.set(next);
    this.doc.documentElement.setAttribute('data-theme', next);
    try {
      this.doc.defaultView?.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Safari privado ou cookies bloqueados: a escolha vale só para esta visita.
    }
    this.doc.head
      .querySelectorAll('meta[name="theme-color"]')
      .forEach((meta) => meta.setAttribute('content', THEME_COLORS[next]));
  }
}
