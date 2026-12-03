import * as content from './index';
import type { LocalizedText } from './types';

interface Found {
  path: string;
  text: LocalizedText;
}

/** Percorre todo o conteúdo exportado e junta cada LocalizedText (objeto com `pt`). */
function collectLocalized(value: unknown, path: string, out: Found[]): Found[] {
  if (Array.isArray(value)) {
    value.forEach((item, i) => collectLocalized(item, `${path}[${i}]`, out));
  } else if (value !== null && typeof value === 'object') {
    if ('pt' in value) {
      out.push({ path, text: value as LocalizedText });
    } else {
      for (const [key, item] of Object.entries(value))
        collectLocalized(item, `${path}.${key}`, out);
    }
  }
  return out;
}

const all = collectLocalized(content, 'content', []);

describe('conteúdo', () => {
  it('encontra o texto do site inteiro', () => {
    expect(all.length).toBeGreaterThan(100);
  });

  it('todo LocalizedText tem pt preenchido', () => {
    const empty = all.filter(({ text }) => typeof text.pt !== 'string' || text.pt.trim() === '');
    expect(empty.map(({ path }) => path)).toEqual([]);
  });

  it('todo LocalizedText tem en preenchido', () => {
    const missing = all.filter(({ text }) => typeof text.en !== 'string' || text.en.trim() === '');
    expect(missing.map(({ path }) => path)).toEqual([]);
  });

  it('en tem nas pontas os mesmos espaços do pt (trechos de RichSegment, texto do selo)', () => {
    const edges = (s: string) => [/^\s*/.exec(s)?.[0], /\s*$/.exec(s)?.[0]];
    const odd = all.filter(
      ({ text }) =>
        typeof text.en === 'string' &&
        JSON.stringify(edges(text.en)) !== JSON.stringify(edges(text.pt)),
    );
    expect(odd.map(({ path }) => path)).toEqual([]);
  });

  it('LocalizedText só tem as chaves pt e en', () => {
    const odd = all.filter(({ text }) =>
      Object.keys(text).some((key) => key !== 'pt' && key !== 'en'),
    );
    expect(odd.map(({ path }) => path)).toEqual([]);
  });

  it('título da página segue a SPEC §8', () => {
    expect(content.seo.title.pt).toBe('Felipe Magalhães · Back-end e Arquitetura de Software');
  });

  it.each(['pt', 'en'] as const)(
    'descrição para buscadores (%s) tem até 155 caracteres',
    (lang) => {
      expect(content.seo.description[lang].length).toBeGreaterThan(50);
      expect(content.seo.description[lang].length).toBeLessThanOrEqual(155);
    },
  );
});
