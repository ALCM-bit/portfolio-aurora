import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  viewChildren,
} from '@angular/core';
import { bands } from '../../content';
import { InViewService } from '../../core/in-view.service';
import { bandSpeed } from '../../core/motion-math';
import { MotionService } from '../../core/motion.service';
import { ScrollService } from '../../core/scroll.service';
import { LocalizePipe } from '../../shared/localize.pipe';

interface Track {
  readonly el: HTMLElement;
  readonly dir: 1 | -1;
  x: number;
  unit: number;
}

/**
 * Duas faixas de tecnologias entre o hero e a seção Sobre (DESIGN §4.3), decorativas.
 * Cada trilha tem quatro cópias das palavras e anda em loop de uma cópia (a "unidade"),
 * em sentidos opostos e mais rápido quando a página rola. Só no navegador; com reduced motion, paradas.
 */
@Component({
  selector: 'app-bands',
  imports: [LocalizePipe],
  templateUrl: './bands.component.html',
  styleUrl: './bands.component.css',
})
export class Bands {
  protected readonly lines = [
    { name: 'b1', dir: 1, words: bands.primary },
    { name: 'b2', dir: -1, words: bands.secondary },
  ] as const;
  protected readonly copies = [0, 1, 2, 3];

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private readonly trackRefs = viewChildren<ElementRef<HTMLElement>>('track');
  private readonly doc = inject(DOCUMENT);
  private readonly motion = inject(MotionService);
  private readonly scroll = inject(ScrollService);
  private readonly inView = inject(InViewService);
  private readonly destroyRef = inject(DestroyRef);

  constructor() {
    afterNextRender(() => this.start());
  }

  private start(): void {
    const tracks: Track[] = this.trackRefs().map((ref, i) => ({
      el: ref.nativeElement,
      dir: this.lines[i].dir,
      x: 0,
      unit: 1,
    }));
    const measure = () => tracks.forEach((t) => (t.unit = t.el.scrollWidth / 4 || 1));
    const place = () =>
      tracks.forEach((t) => {
        const m = ((t.x % t.unit) + t.unit) % t.unit;
        t.el.style.transform = `translate3d(${-m}px,0,0)`;
      });
    // A fonte pode chegar depois da primeira medição: sem medir de novo, o loop pularia.
    const remeasure = () => {
      measure();
      place();
    };

    measure();
    tracks.forEach((t, i) => (t.x = i ? t.unit * 0.5 : 0));
    place();

    let alive = true;
    this.doc.fonts?.ready.then(() => alive && remeasure());
    const win = this.doc.defaultView!;
    win.addEventListener('resize', remeasure, { passive: true });

    let stopFrames: (() => void) | undefined;
    const stopWatching = this.motion.reduced()
      ? () => undefined
      : this.inView.watch(this.host, (visible) => {
          if (visible) {
            stopFrames ??= this.scroll.onFrame(() => {
              const speed = bandSpeed(this.scroll.velocity());
              tracks.forEach((t) => (t.x += speed * t.dir));
              place();
            });
          } else {
            stopFrames?.();
            stopFrames = undefined;
          }
        });

    this.destroyRef.onDestroy(() => {
      alive = false;
      win.removeEventListener('resize', remeasure);
      stopWatching();
      stopFrames?.();
    });
  }
}
