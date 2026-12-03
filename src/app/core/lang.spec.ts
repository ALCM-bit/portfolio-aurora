import { langFromPath, pagePath } from './lang';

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

describe('pagePath', () => {
  it('devolve o caminho de cada idioma', () => {
    expect(pagePath('pt')).toBe('/');
    expect(pagePath('en')).toBe('/en');
  });
});
