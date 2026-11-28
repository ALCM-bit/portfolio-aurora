import { THEME_COLORS, type Theme } from '../../core/theme-colors';

/** Tamanho real do canvas; o CSS estica para o hero inteiro. */
export const AURORA_WIDTH = 160;
export const AURORA_HEIGHT = 100;
/** Instante do quadro estático (reduced motion) e deslocamento do relógio do laço, como no protótipo. */
export const AURORA_T0 = 9000;

/** Centro (px, py) e raio (r) relativos ao canvas; cada blob oscila com amplitude a e velocidade s. */
export interface AuroraBlob {
  readonly r: number;
  readonly px: number;
  readonly py: number;
  readonly ax: number;
  readonly ay: number;
  readonly sx: number;
  readonly sy: number;
  readonly o: number;
}

/** Copiados de reference/aurora.html. */
export const AURORA_BLOBS: readonly AuroraBlob[] = [
  { r: 0.5, px: 0.72, py: 0.3, ax: 0.2, ay: 0.22, sx: 0.00021, sy: 0.00027, o: 0 },
  { r: 0.58, px: 0.25, py: 0.55, ax: 0.22, ay: 0.25, sx: 0.00017, sy: 0.00023, o: 2.1 },
  { r: 0.62, px: 0.55, py: 0.8, ax: 0.3, ay: 0.16, sx: 0.00013, sy: 0.00019, o: 4.2 },
  { r: 0.28, px: 0.85, py: 0.62, ax: 0.12, ay: 0.2, sx: 0.00029, sy: 0.00033, o: 1.3 },
];

/** "r,g,b" e opacidade no centro do brilho. */
export type AuroraColor = readonly [rgb: string, alpha: number];

export interface AuroraPalette {
  /** O mesmo --bg do tema, para o canvas sumir na página. */
  readonly bg: string;
  readonly op: GlobalCompositeOperation;
  /** Uma cor por blob, na ordem de AURORA_BLOBS. */
  readonly colors: readonly AuroraColor[];
  readonly pointer: AuroraColor;
}

/* Copiadas de reference/aurora.html: púrpura 114,48,115 · verde-mar 19,141,100 · orquídea 208,119,175 · celadon 157,221,162 */
export const AURORA_PALETTE: Record<Theme, AuroraPalette> = {
  dark: {
    bg: THEME_COLORS.dark,
    op: 'lighter',
    colors: [
      ['114,48,115', 0.95],
      ['19,141,100', 0.6],
      ['114,48,115', 0.7],
      ['208,119,175', 0.42],
    ],
    pointer: ['157,221,162', 0.3],
  },
  light: {
    bg: THEME_COLORS.light,
    op: 'source-over',
    colors: [
      ['208,119,175', 0.62],
      ['157,221,162', 0.85],
      ['208,119,175', 0.4],
      ['114,48,115', 0.24],
    ],
    pointer: ['255,255,255', 0.55],
  },
};

/** Brilho que segue o ponteiro: posição atual (x, y) e alvo (tx, ty), relativos ao canvas. */
export interface AuroraPointer {
  x: number;
  y: number;
  tx: number;
  ty: number;
  on: boolean;
}

export const newAuroraPointer = (): AuroraPointer => ({
  x: 0.5,
  y: 0.3,
  tx: 0.5,
  ty: 0.3,
  on: false,
});

/**
 * Pinta um quadro: fundo do tema e um gradiente radial por blob, na posição do instante `t` (ms).
 * Também aproxima o brilho do ponteiro 6% do alvo e, se ele estiver aceso, pinta o brilho.
 */
export function drawAurora(
  ctx: CanvasRenderingContext2D,
  t: number,
  palette: AuroraPalette,
  pointer: AuroraPointer,
): void {
  const W = AURORA_WIDTH;
  const H = AURORA_HEIGHT;
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = palette.op;

  const glow = (x: number, y: number, r: number, [rgb, alpha]: AuroraColor) => {
    const gradient = ctx.createRadialGradient(x, y, 0, x, y, r);
    gradient.addColorStop(0, `rgba(${rgb},${alpha})`);
    gradient.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
  };

  AURORA_BLOBS.forEach((b, i) =>
    glow(
      (b.px + Math.sin(t * b.sx + b.o) * b.ax) * W,
      (b.py + Math.cos(t * b.sy + b.o * 1.7) * b.ay) * H,
      b.r * W,
      palette.colors[i],
    ),
  );

  pointer.x += (pointer.tx - pointer.x) * 0.06;
  pointer.y += (pointer.ty - pointer.y) * 0.06;
  if (pointer.on) glow(pointer.x * W, pointer.y * H, 0.22 * W, palette.pointer);
}
