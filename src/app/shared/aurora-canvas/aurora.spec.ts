import { installFakeCanvas, type FakeCanvas } from '../../../testing/fake-canvas';
import { AURORA_BLOBS, AURORA_PALETTE, drawAurora, newAuroraPointer } from './aurora';

describe('drawAurora', () => {
  let fake: FakeCanvas;
  let canvas: HTMLCanvasElement;
  let ctx: CanvasRenderingContext2D;

  beforeEach(() => {
    fake = installFakeCanvas();
    canvas = document.createElement('canvas');
    ctx = canvas.getContext('2d')!;
  });

  afterEach(() => fake.restore());

  it('no escuro, pinta o fundo #170A18 e soma os quatro blobs da paleta escura', () => {
    drawAurora(ctx, 9000, AURORA_PALETTE.dark, newAuroraPointer());
    expect(fake.lastFrame(canvas)).toEqual([
      'source-over #170A18',
      'lighter rgba(114,48,115,0.95)→rgba(114,48,115,0)',
      'lighter rgba(19,141,100,0.6)→rgba(19,141,100,0)',
      'lighter rgba(114,48,115,0.7)→rgba(114,48,115,0)',
      'lighter rgba(208,119,175,0.42)→rgba(208,119,175,0)',
    ]);
  });

  it('no claro, pinta o fundo #FBDAF7 e sobrepõe os blobs da paleta clara', () => {
    drawAurora(ctx, 9000, AURORA_PALETTE.light, newAuroraPointer());
    expect(fake.lastFrame(canvas)).toEqual([
      'source-over #FBDAF7',
      'source-over rgba(208,119,175,0.62)→rgba(208,119,175,0)',
      'source-over rgba(157,221,162,0.85)→rgba(157,221,162,0)',
      'source-over rgba(208,119,175,0.4)→rgba(208,119,175,0)',
      'source-over rgba(114,48,115,0.24)→rgba(114,48,115,0)',
    ]);
  });

  it('posiciona os blobs pela fórmula do protótipo, num canvas de 160 × 100', () => {
    drawAurora(ctx, 9000, AURORA_PALETTE.dark, newAuroraPointer());
    const expected = AURORA_BLOBS.map((b) => ({
      x: (b.px + Math.sin(9000 * b.sx + b.o) * b.ax) * 160,
      y: (b.py + Math.cos(9000 * b.sy + b.o * 1.7) * b.ay) * 100,
      r: b.r * 160,
    }));
    expect(fake.gradients(canvas)).toEqual(expected);
    expect(expected[0]).toEqual({
      x: (0.72 + Math.sin(9000 * 0.00021) * 0.2) * 160,
      y: (0.3 + Math.cos(9000 * 0.00027) * 0.22) * 100,
      r: 80,
    });
  });

  it('com o ponteiro aceso, desenha um quinto brilho que anda 6% até o alvo', () => {
    const pointer = { x: 0.5, y: 0.3, tx: 1, ty: 0.8, on: true };
    drawAurora(ctx, 9000, AURORA_PALETTE.dark, pointer);
    expect(pointer.x).toBeCloseTo(0.53);
    expect(pointer.y).toBeCloseTo(0.33);
    expect(fake.lastFrame(canvas).at(-1)).toBe('lighter rgba(157,221,162,0.3)→rgba(157,221,162,0)');
    const glow = fake.gradients(canvas).at(-1)!;
    expect(glow.x).toBeCloseTo(0.53 * 160);
    expect(glow.y).toBeCloseTo(0.33 * 100);
    expect(glow.r).toBeCloseTo(0.22 * 160);
  });

  it('com o ponteiro apagado, ele ainda anda até o alvo, mas não acende', () => {
    const pointer = { x: 0.5, y: 0.3, tx: 1, ty: 0.8, on: false };
    drawAurora(ctx, 9000, AURORA_PALETTE.light, pointer);
    expect(pointer.x).toBeCloseTo(0.53);
    expect(fake.lastFrame(canvas)).toHaveLength(5);
  });
});
