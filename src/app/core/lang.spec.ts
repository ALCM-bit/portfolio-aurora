import { langFromPath, pagePath, sectionHref } from './lang';

describe('langFromPath', () => {
  it.each([
    ['/', 'pt'],
    ['/en', 'en'],
    ['/en/', 'en'],
    ['/english', 'pt'],
    ['/EN', 'pt'],
    ['', 'pt'],
  ] as const)('%j vira %s', (pathname, lang) => {
    expect(langFromPath(pathname)).toBe(lang);
  });
});

describe('sectionHref', () => {
  it('aponta para a seção da página do idioma, sem barra dupla', () => {
    expect(sectionHref('pt', 'sobre')).toBe('/#sobre');
    expect(sectionHref('en', 'sobre')).toBe('/en#sobre');
  });
});

describe('pagePath', () => {
  it('devolve o caminho de cada idioma', () => {
    expect(pagePath('pt')).toBe('/');
    expect(pagePath('en')).toBe('/en');
  });
});
