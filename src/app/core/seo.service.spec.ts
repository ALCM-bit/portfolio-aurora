import { TestBed } from '@angular/core/testing';
import { profile, seo, shareImage, siteUrl } from '../content';
import { LANG } from './lang';
import { SITE_URL, SeoService } from './seo.service';

describe('SeoService', () => {
  const initialLang = document.documentElement.getAttribute('lang');

  afterEach(() => {
    if (initialLang === null) document.documentElement.removeAttribute('lang');
    else document.documentElement.setAttribute('lang', initialLang);
    document.head
      .querySelectorAll(
        'meta[name], meta[property], link[rel="canonical"], link[rel="alternate"], script[type="application/ld+json"]',
      )
      .forEach((el) => el.remove());
    TestBed.resetTestingModule();
  });

  function apply(origin?: string): SeoService {
    if (origin)
      TestBed.configureTestingModule({ providers: [{ provide: SITE_URL, useValue: origin }] });
    const service = TestBed.inject(SeoService);
    service.apply();
    return service;
  }
  const head = () => document.head;
  const canonical = () => head().querySelector('link[rel="canonical"]')?.getAttribute('href');
  const content = (selector: string) => head().querySelector(selector)?.getAttribute('content');
  /** { 'og:title': '…', … } com as metas cujo atributo `attr` começa por `prefix`. */
  const metas = (attr: 'name' | 'property', prefix: string) =>
    Object.fromEntries(
      [...head().querySelectorAll(`meta[${attr}^="${prefix}"]`)].map((m) => [
        m.getAttribute(attr),
        m.getAttribute('content'),
      ]),
    );
  const jsonLd = () =>
    JSON.parse(head().querySelector('script[type="application/ld+json"]')!.textContent!);

  it('escreve o título e a descrição de content/site.ts', () => {
    apply('https://site.test');
    expect(document.title).toBe(seo.title.pt);
    expect(content('meta[name="description"]')).toBe(seo.description.pt);
  });

  it('o canonical é a raiz do endereço público', () => {
    apply('https://site.test');
    expect(canonical()).toBe('https://site.test/');
  });

  it('sem endereço configurado, usa o provisório de content/site.ts', () => {
    apply();
    expect(canonical()).toBe(`${siteUrl}/`);
  });

  it('Open Graph e Twitter Card levam o título, a descrição e a imagem de compartilhamento', () => {
    apply('https://site.test');
    expect(metas('property', 'og:')).toEqual({
      'og:type': 'website',
      'og:locale': 'pt_BR',
      'og:locale:alternate': 'en_US',
      'og:site_name': 'Felipe Magalhães',
      'og:url': 'https://site.test/',
      'og:title': seo.title.pt,
      'og:description': seo.description.pt,
      'og:image': 'https://site.test/og-image.png',
      'og:image:type': 'image/png',
      'og:image:width': '1200',
      'og:image:height': '630',
      'og:image:alt': shareImage.alt.pt,
    });
    expect(metas('name', 'twitter:')).toEqual({
      'twitter:card': 'summary_large_image',
      'twitter:title': seo.title.pt,
      'twitter:description': seo.description.pt,
      'twitter:image': 'https://site.test/og-image.png',
      'twitter:image:alt': shareImage.alt.pt,
    });
  });

  it('JSON-LD Person com nome, cargo e empresa atuais, contato, perfis e o que ele conhece', () => {
    apply('https://site.test');
    expect(jsonLd()).toEqual({
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: 'Felipe Magalhães',
      url: 'https://site.test/',
      jobTitle: 'Full Stack Developer Júnior',
      worksFor: { '@type': 'Organization', name: 'MXM Sistemas' },
      email: profile.links.email,
      sameAs: [profile.links.linkedin, profile.links.github],
      knowsAbout: [
        'C#',
        '.NET',
        'SQL',
        'Oracle',
        'MongoDB',
        'Microsserviços',
        'DDD',
        'Docker',
        'AWS',
        'Angular',
        'TypeScript',
        'HTML',
        'CSS',
        'JavaScript',
      ],
    });
  });

  it('os três hreflang apontam para as duas páginas e o x-default para a raiz', () => {
    apply('https://site.test');
    const alternates = [...head().querySelectorAll('link[rel="alternate"]')].map((l) => [
      l.getAttribute('hreflang'),
      l.getAttribute('href'),
    ]);
    expect(alternates).toEqual([
      ['pt-BR', 'https://site.test/'],
      ['en', 'https://site.test/en'],
      ['x-default', 'https://site.test/'],
    ]);
  });

  it('em /en, canonical, og:url, locale, imagem, textos e JSON-LD saem em inglês', () => {
    TestBed.configureTestingModule({ providers: [{ provide: LANG, useValue: 'en' }] });
    apply('https://site.test');
    expect(canonical()).toBe('https://site.test/en');
    expect(document.title).toBe(seo.title.en);
    expect(content('meta[name="description"]')).toBe(seo.description.en);
    expect(content('meta[property="og:url"]')).toBe('https://site.test/en');
    expect(content('meta[property="og:locale"]')).toBe('en_US');
    expect(content('meta[property="og:locale:alternate"]')).toBe('pt_BR');
    expect(content('meta[property="og:image"]')).toBe('https://site.test/og-image-en.png');
    expect(content('meta[name="twitter:image"]')).toBe('https://site.test/og-image-en.png');
    expect(content('meta[property="og:image:alt"]')).toBe(shareImage.alt.en);
    expect(jsonLd().url).toBe('https://site.test/en');
    expect(jsonLd().jobTitle).toBe('Junior Full Stack Developer');
    expect(head().querySelectorAll('link[rel="alternate"]')).toHaveLength(3);
  });

  it('em /en, o knowsAbout do JSON-LD sai em inglês', () => {
    TestBed.configureTestingModule({ providers: [{ provide: LANG, useValue: 'en' }] });
    apply();
    expect(jsonLd().knowsAbout).toContain('Microservices');
    expect(jsonLd().knowsAbout).not.toContain('Microsserviços');
  });

  it('o <html lang> segue o idioma da página: pt-BR em /, en em /en', () => {
    document.documentElement.setAttribute('lang', 'xx');
    apply();
    expect(document.documentElement.getAttribute('lang')).toBe('pt-BR');

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [{ provide: LANG, useValue: 'en' }] });
    apply();
    expect(document.documentElement.getAttribute('lang')).toBe('en');
  });

  it('o JSON-LD escapa "<", para nenhum valor fechar o <script> no HTML do prerender', () => {
    apply('https://site.test/</script><script>alert(1)</script>');
    const text = head().querySelector('script[type="application/ld+json"]')!.textContent!;
    expect(text).not.toContain('<');
    expect(jsonLd().url).toBe('https://site.test/</script><script>alert(1)</script>/');
  });

  it('chamar de novo atualiza as tags sem duplicar', () => {
    const service = apply('https://site.test');
    service.apply();
    expect(head().querySelectorAll('link[rel="canonical"]')).toHaveLength(1);
    expect(head().querySelectorAll('script[type="application/ld+json"]')).toHaveLength(1);
    expect(head().querySelectorAll('meta[property="og:title"]')).toHaveLength(1);
    expect(head().querySelectorAll('meta[name="description"]')).toHaveLength(1);
  });
});
