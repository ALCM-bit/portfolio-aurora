import { DOCUMENT } from '@angular/common';
import { Injectable, InjectionToken, inject } from '@angular/core';
import { Meta, Title } from '@angular/platform-browser';
import { LANG, pagePath, type Lang } from './lang';
import { jobs, profile, seo, shareImage, siteUrl, stack } from '../content';
import { localize } from '../shared/localize.pipe';

/**
 * Origem pública do site, sem barra no fim. No prerender vem do ambiente do build
 * (app.config.server.ts, docs/adr/0004); sem isso, fica o endereço provisório de content/site.ts.
 */
export const SITE_URL = new InjectionToken<string>('SITE_URL', {
  providedIn: 'root',
  factory: () => siteUrl,
});

const LOCALE: Record<Lang, string> = { pt: 'pt_BR', en: 'en_US' };

/**
 * Metadados da página: `<html lang>` e, no <head>, título, descrição, canonical, Open Graph, Twitter Card
 * e JSON-LD Person (SPEC §8).
 * Roda só no prerender (app.config.server.ts): o navegador recebe as tags prontas no HTML e não mexe nelas.
 */
@Injectable({ providedIn: 'root' })
export class SeoService {
  private readonly doc = inject(DOCUMENT);
  private readonly title = inject(Title);
  private readonly meta = inject(Meta);
  private readonly origin = inject(SITE_URL);
  private readonly lang = inject(LANG);

  apply(): void {
    const page = this.url(this.lang);
    const image = `${this.origin}${localize(shareImage.path, this.lang)}`;
    const other: Lang = this.lang === 'en' ? 'pt' : 'en';
    const title = localize(seo.title, this.lang);
    const description = localize(seo.description, this.lang);
    const imageAlt = localize(shareImage.alt, this.lang);

    this.doc.documentElement.setAttribute('lang', this.lang === 'en' ? 'en' : 'pt-BR');
    this.title.setTitle(title);
    this.meta.updateTag({ name: 'description', content: description });
    this.link('canonical', page);
    // pt-BR e en apontam cada um para a sua página; x-default, para a raiz (português).
    this.link('alternate', this.url('pt'), 'pt-BR');
    this.link('alternate', this.url('en'), 'en');
    this.link('alternate', this.url('pt'), 'x-default');

    const openGraph: Record<string, string> = {
      type: 'website',
      locale: LOCALE[this.lang],
      'locale:alternate': LOCALE[other],
      site_name: profile.name,
      url: page,
      title,
      description,
      image,
      'image:type': 'image/png',
      'image:width': String(shareImage.width),
      'image:height': String(shareImage.height),
      'image:alt': imageAlt,
    };
    for (const [key, content] of Object.entries(openGraph))
      this.meta.updateTag({ property: `og:${key}`, content });

    const twitter: Record<string, string> = {
      card: 'summary_large_image',
      title,
      description,
      image,
      'image:alt': imageAlt,
    };
    for (const [key, content] of Object.entries(twitter))
      this.meta.updateTag({ name: `twitter:${key}`, content });

    this.jsonLd(person(page, this.lang));
  }

  /** Endereço público da página de um idioma: `${origem}/` ou `${origem}/en` (sem barra no fim). */
  private url(lang: Lang): string {
    const path = pagePath(lang);
    return path === '/' ? `${this.origin}/` : `${this.origin}${path}`;
  }

  private link(rel: string, href: string, hreflang?: string): void {
    const selector = `link[rel="${rel}"]${hreflang ? `[hreflang="${hreflang}"]` : ''}`;
    let link = this.doc.head.querySelector(selector);
    if (!link) {
      link = this.doc.createElement('link');
      link.setAttribute('rel', rel);
      if (hreflang) link.setAttribute('hreflang', hreflang);
      this.doc.head.appendChild(link);
    }
    link.setAttribute('href', href);
  }

  private jsonLd(data: object): void {
    let script = this.doc.head.querySelector('script[type="application/ld+json"]');
    if (!script) {
      script = this.doc.createElement('script');
      script.setAttribute('type', 'application/ld+json');
      this.doc.head.appendChild(script);
    }
    // "<" vira <: nenhum texto fecha o <script> antes da hora no HTML serializado.
    script.textContent = JSON.stringify(data).replace(/</g, '\\u003c');
  }
}

/** Person do schema.org com o cargo e a empresa do emprego atual (o que não tem data de fim). */
function person(page: string, lang: Lang): object {
  const current = jobs.find((job) => job.to === null);
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    url: page,
    ...(current && {
      jobTitle: localize(current.role, lang),
      worksFor: { '@type': 'Organization', name: current.company },
    }),
    email: profile.links.email,
    sameAs: [profile.links.linkedin, profile.links.github],
    knowsAbout: stack.flatMap((column) => column.skills.map((skill) => localize(skill.name, lang))),
  };
}
