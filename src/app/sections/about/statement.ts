/** Pedaço da frase do Sobre: uma palavra, com o índice dela na frase, ou um espaço (`word` vazio). */
export interface StatementToken {
  readonly word: string;
  readonly index: number;
}

/** Trecho da frase. Os trechos com ênfase saem dentro de um <em>. */
export interface StatementPart {
  readonly emphasis: boolean;
  readonly tokens: readonly StatementToken[];
}

const SPACE: StatementToken = { word: '', index: -1 };

/**
 * Divide a frase em palavras e espaços como o protótipo fazia no navegador: cada sequência de
 * espaços vira um espaço só, e as palavras são numeradas na ordem da frase inteira.
 */
export function splitStatement(
  segments: readonly { readonly text: string; readonly emphasis?: boolean }[],
): {
  readonly parts: readonly StatementPart[];
  readonly count: number;
} {
  let count = 0;
  const parts = segments.map(({ text, emphasis }) => ({
    emphasis: !!emphasis,
    tokens: text
      .split(/(\s+)/)
      .filter((piece) => piece !== '')
      .map((piece) => (/^\s+$/.test(piece) ? SPACE : { word: piece, index: count++ })),
  }));
  return { parts, count };
}
