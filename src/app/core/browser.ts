import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import { DestroyRef, PLATFORM_ID, Signal, inject, signal } from '@angular/core';

/** true no navegador, false no prerender. Chame em contexto de injeção. */
export function injectIsBrowser(): boolean {
  return isPlatformBrowser(inject(PLATFORM_ID));
}

/**
 * Signal de uma media query. No servidor (ou sem matchMedia) vale sempre false
 * e não toca em window. Remove o listener quando o injetor é destruído.
 */
export function injectMediaQuery(query: string): Signal<boolean> {
  const win = inject(DOCUMENT).defaultView;
  if (!injectIsBrowser() || typeof win?.matchMedia !== 'function') {
    return signal(false).asReadonly();
  }
  const list = win.matchMedia(query);
  const matches = signal(list.matches);
  const onChange = (event: MediaQueryListEvent) => matches.set(event.matches);
  list.addEventListener('change', onChange);
  inject(DestroyRef).onDestroy(() => list.removeEventListener('change', onChange));
  return matches.asReadonly();
}
