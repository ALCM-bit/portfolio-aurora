/**
 * Tipos do conteúdo. Todo texto visível é LocalizedText desde a v1, para a rota /en da fase 2.
 * Na v1 só `pt` é preenchido; o pipe `localize` escolhe o idioma.
 */
export interface LocalizedText {
  readonly pt: string;
  readonly en?: string;
}

/** Texto em português e, quando houver, em inglês (o `en` vira obrigatório na Task 2). */
export const t = (pt: string, en?: string): LocalizedText =>
  en === undefined ? { pt } : { pt, en };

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
