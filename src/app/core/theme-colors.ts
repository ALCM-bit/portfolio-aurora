/* Sem Angular de propósito: scripts/generate-images.mts empacota a aurora (que usa estas cores) fora do app. */

export type Theme = 'dark' | 'light';

/** Valores de --bg em cada tema (docs/DESIGN.md §1), usados no <meta name="theme-color"> e no fundo da aurora. */
export const THEME_COLORS: Record<Theme, string> = { dark: '#170A18', light: '#FBDAF7' };
