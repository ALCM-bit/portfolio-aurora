import {
  afterNextRender,
  Component,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { InViewService } from '../../core/in-view.service';
import { MotionService } from '../../core/motion.service';
import { ScrollService } from '../../core/scroll.service';
import { ThemeService } from '../../core/theme.service';
import {
  AURORA_HEIGHT,
  AURORA_PALETTE,
  AURORA_T0,
  AURORA_WIDTH,
  type AuroraPalette,
  drawAurora,
  newAuroraPointer,
} from './aurora';

/**
 * Campo de cor do hero (DESIGN §5): canvas de 160 × 100 esticado sobre o elemento pai.
 * Só desenha no navegador. Com movimento, anima no laço do ScrollService enquanto está na tela
 * e acende um brilho sob o ponteiro (eventos no elemento pai, que fica por cima do canvas);
 * com reduced motion, fica no quadro de t = 9000. Redesenha quando o tema muda.
 */
@Component({
  selector: 'app-aurora-canvas',
  template: `<canvas #canvas [attr.width]="width" [attr.height]="height"></canvas>`,
  styleUrl: './aurora-canvas.component.css',
  host: { 'aria-hidden': 'true' },
})
export class AuroraCanvas {
  protected readonly width = AURORA_WIDTH;
  protected readonly height = AURORA_HEIGHT;

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  private readonly theme = inject(ThemeService);
  private readonly motion = inject(MotionService);
  private readonly scroll = inject(ScrollService);
  private readonly inView = inject(InViewService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly pointer = newAuroraPointer();
  private ctx: CanvasRenderingContext2D | null = null;
  /** Instante e paleta do último quadro pintado. */
  private t = AURORA_T0;
  private palette?: AuroraPalette;

  constructor() {
    // O tema mudou: repinta o quadro atual com a outra paleta (sem laço, nada mais repintaria).
    effect(() => {
      const palette = AURORA_PALETTE[this.theme.theme()];
      if (this.ctx && palette !== this.palette) this.draw(this.t);
    });
    afterNextRender(() => this.start());
  }

  private draw(t: number): void {
    this.t = t;
    this.palette = AURORA_PALETTE[this.theme.theme()];
    drawAurora(this.ctx!, t, this.palette, this.pointer);
  }

  private start(): void {
    this.ctx = this.canvas().nativeElement.getContext('2d');
    if (!this.ctx) return;
    this.draw(AURORA_T0);
    if (this.motion.reduced()) return;

    const area = this.host.parentElement ?? this.host;
    const move = (event: PointerEvent) => {
      const rect = area.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      this.pointer.tx = (event.clientX - rect.left) / rect.width;
      this.pointer.ty = (event.clientY - rect.top) / rect.height;
      this.pointer.on = true;
    };
    const leave = () => (this.pointer.on = false);
    area.addEventListener('pointermove', move);
    area.addEventListener('pointerleave', leave);

    let stopFrames: (() => void) | undefined;
    const stopWatching = this.inView.watch(this.host, (visible) => {
      if (visible) {
        stopFrames ??= this.scroll.onFrame((t) => this.draw(t + AURORA_T0));
      } else {
        stopFrames?.();
        stopFrames = undefined;
      }
    });

    this.destroyRef.onDestroy(() => {
      stopWatching();
      stopFrames?.();
      area.removeEventListener('pointermove', move);
      area.removeEventListener('pointerleave', leave);
    });
  }
}
