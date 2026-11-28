/**
 * Contexto 2D falso (o jsdom não desenha). Cada pintura vira uma linha de texto:
 * `<globalCompositeOperation> <cor>` para cor lisa (o fundo) e `<op> <cor do centro>→<cor da borda>`
 * para gradiente. Um quadro começa a cada pintura de cor lisa.
 */
export interface FakeCanvas {
  /** Quadros pintados neste canvas, na ordem. */
  frames(canvas: HTMLCanvasElement): string[][];
  lastFrame(canvas: HTMLCanvasElement): string[];
  /** Centro e raio de cada gradiente radial criado neste canvas, na ordem. */
  gradients(canvas: HTMLCanvasElement): { x: number; y: number; r: number }[];
  /** Quantas vezes alguém pediu um contexto. */
  contextRequests(): number;
  restore(): void;
}

class FakeGradient {
  readonly stops: string[] = [];
  constructor(
    readonly x: number,
    readonly y: number,
    readonly r: number,
  ) {}
  addColorStop(_offset: number, color: string): void {
    this.stops.push(color);
  }
}

class FakeContext {
  readonly paints: string[] = [];
  readonly gradients: FakeGradient[] = [];
  globalCompositeOperation = 'source-over';
  fillStyle: string | FakeGradient = '#000000';

  createRadialGradient(_x0: number, _y0: number, _r0: number, x1: number, y1: number, r1: number) {
    const gradient = new FakeGradient(x1, y1, r1);
    this.gradients.push(gradient);
    return gradient;
  }

  fillRect(): void {
    const fill =
      typeof this.fillStyle === 'string' ? this.fillStyle : this.fillStyle.stops.join('→');
    this.paints.push(`${this.globalCompositeOperation} ${fill}`);
  }
}

export function installFakeCanvas(): FakeCanvas {
  const contexts = new WeakMap<HTMLCanvasElement, FakeContext>();
  const contextOf = (canvas: HTMLCanvasElement) => {
    let context = contexts.get(canvas);
    if (!context) contexts.set(canvas, (context = new FakeContext()));
    return context;
  };
  const getContext = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockImplementation(function (this: HTMLCanvasElement) {
      return contextOf(this) as unknown as CanvasRenderingContext2D;
    } as unknown as HTMLCanvasElement['getContext']);

  const frames = (canvas: HTMLCanvasElement) => {
    const result: string[][] = [];
    for (const paint of contexts.get(canvas)?.paints ?? []) {
      if (!paint.includes('→')) result.push([]);
      result.at(-1)?.push(paint);
    }
    return result;
  };

  return {
    frames,
    lastFrame: (canvas) => frames(canvas).at(-1) ?? [],
    gradients: (canvas) =>
      (contexts.get(canvas)?.gradients ?? []).map(({ x, y, r }) => ({ x, y, r })),
    contextRequests: () => getContext.mock.calls.length,
    restore: () => getContext.mockRestore(),
  };
}
