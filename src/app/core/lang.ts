import { PlatformLocation } from '@angular/common';
import { InjectionToken, inject } from '@angular/core';

/** Idioma da página: português em `/`, inglês em `/en`. */
export type Lang = 'pt' | 'en';

/** `'en'` em `/en` e `/en/...`; qualquer outro caminho é português. */
export function langFromPath(pathname: string): Lang {
  return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'pt';
}

/** Caminho da página de cada idioma. */
export function pagePath(lang: Lang): string {
  return lang === 'en' ? '/en' : '/';
}

/**
 * Link para uma seção da própria página: `/#sobre` em português, `/en#sobre` em inglês.
 * Com `<base href="/">`, um `#sobre` solto levaria de `/en` para `/`; o caminho completo
 * mantém a navegação no mesmo documento (sem recarregar).
 */
export function sectionHref(lang: Lang, id: string): string {
  return `${lang === 'en' ? '/en' : '/'}#${id}`;
}

/**
 * Idioma da página, lido do caminho da URL. O `PlatformLocation` existe no prerender e no
 * navegador, então os dois chegam ao mesmo valor sem o Router.
 */
export const LANG = new InjectionToken<Lang>('LANG', {
  providedIn: 'root',
  factory: () => langFromPath(inject(PlatformLocation).pathname),
});
