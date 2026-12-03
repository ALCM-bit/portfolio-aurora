/**
 * Tipos do conteúdo. Todo texto visível é LocalizedText: português na página `/`, inglês em `/en`.
 * O pipe `localize` escolhe o idioma da página.
 */
export interface LocalizedText {
  readonly pt: string;
  readonly en: string;
}

/** Texto em português e em inglês. */
export const t = (pt: string, en: string): LocalizedText => ({ pt, en });

/** Nome próprio ou de tecnologia num campo de texto traduzível: igual nos dois idiomas. */
export const same = (text: string): LocalizedText => t(text, text);

/**
 * Trecho de um texto com ênfase: `emphasis` sai em Fraunces itálico na cor --accent,
 * `lineBreakBefore` quebra a linha antes do trecho.
 */
export interface RichSegment {
  readonly text: LocalizedText;
  readonly emphasis?: boolean;
  readonly lineBreakBefore?: boolean;
}

/** Cabeçalho de seção: rótulo pequeno, título com ênfase e introdução opcional. */
export interface SectionHeading {
  readonly eyebrow: LocalizedText;
  readonly title: readonly RichSegment[];
  readonly intro?: LocalizedText;
}
