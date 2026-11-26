/* Contas das animações do protótipo (reference/aurora.html), sem DOM, para testar isoladas. */

export function clamp(v: number, a = 0, b = 1): number {
  return Math.min(b, Math.max(a, v));
}

export function easeOutQuart(p: number): number {
  return 1 - Math.pow(1 - p, 4);
}

/** Escala cada número do texto por `k` (0–1), mantendo o resto: '~6' → '~0', '8–40' em .5 → '4–20'. */
export function countUpText(src: string, k: number): string {
  return src.replace(/\d+/g, (n) => String(Math.round(Number(n) * k)));
}

/**
 * Quantas palavras da frase da seção Sobre já acenderam: começam quando o topo da frase passa de
 * 86 % da altura da janela e terminam (altura da frase + 28 % da janela) depois.
 */
export function litWords(top: number, height: number, vh: number, total: number): number {
  return clamp((vh * 0.86 - top) / (height + vh * 0.28)) * total;
}

/** Quanto o cartão do deck afunda (0–1) conforme o próximo cartão sobe por cima dele. */
export function deckDepth(top: number, height: number, nextTop: number): number {
  return clamp(1 - (nextTop - top) / height);
}

/**
 * Velocidade das faixas em px por quadro: .7 parada, mais 35 % da velocidade de rolagem
 * (limitada a ±80). Rolar para cima inverte o sentido.
 */
export function bandSpeed(vel: number): number {
  const boost = clamp(vel, -80, 80) * 0.35;
  return (0.7 + Math.abs(boost)) * (boost < 0 ? -1 : 1);
}
