import { DOCUMENT } from '@angular/common';
import { DestroyRef, Injectable, inject } from '@angular/core';
import { injectIsBrowser } from './browser';
import { MotionService } from './motion.service';

const noop = () => undefined;

/**
 * Dono do único laço de requestAnimationFrame da página (aurora, faixas, cursor) e dos únicos
 * listeners de scroll e resize. No servidor tudo vira no-op.
 */
@Injectable({ providedIn: 'root' })
export class ScrollService {
  private readonly win = inject(DOCUMENT).defaultView;
  private readonly browser = injectIsBrowser() && !!this.win;
  private readonly motion = inject(MotionService);

  private readonly scrollCallbacks = new Set<() => void>();
  private readonly frameCallbacks = new Set<(t: number) => void>();
  private listening = false;
  private running = false;
  private scrollQueued = 0;
  private frameId = 0;
  private lastY = 0;
  private vel = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.teardown());
  }

  /** Chama `cb` uma vez por quadro em que houve scroll ou resize. Roda também com reduced motion. */
  onScroll(cb: () => void): () => void {
    if (!this.browser) return noop;
    this.listen();
    this.scrollCallbacks.add(cb);
    return () => this.scrollCallbacks.delete(cb);
  }

  /** Chama `cb(t)` a cada quadro. Não liga com reduced motion; o laço para quando ninguém escuta. */
  onFrame(cb: (t: number) => void): () => void {
    if (!this.browser || this.motion.reduced()) return noop;
    this.listen();
    this.frameCallbacks.add(cb);
    if (!this.running) {
      this.running = true;
      this.vel = 0; // a rolagem de quando o laço estava parado não conta
      this.requestFrame();
    }
    return () => {
      this.frameCallbacks.delete(cb);
      if (this.frameCallbacks.size === 0) this.stopLoop();
    };
  }

  /** Deltas de scrollY somados desde o último quadro, decaindo × .86 por quadro. */
  velocity(): number {
    return this.vel;
  }

  private readonly frame = (t: number) => {
    this.frameId = 0;
    this.frameCallbacks.forEach((cb) => cb(t));
    this.vel *= 0.86;
    if (this.running) this.requestFrame();
  };

  private requestFrame() {
    if (!this.frameId) this.frameId = this.win!.requestAnimationFrame(this.frame);
  }

  private readonly onScrollEvent = () => {
    const y = this.win!.scrollY;
    this.vel += y - this.lastY;
    this.lastY = y;
    this.queueScroll();
  };

  private readonly queueScroll = () => {
    if (this.scrollQueued) return;
    this.scrollQueued = this.win!.requestAnimationFrame(() => {
      this.scrollQueued = 0;
      this.scrollCallbacks.forEach((cb) => cb());
    });
  };

  private listen() {
    if (this.listening) return;
    this.listening = true;
    this.lastY = this.win!.scrollY;
    this.win!.addEventListener('scroll', this.onScrollEvent, { passive: true });
    this.win!.addEventListener('resize', this.queueScroll);
  }

  private stopLoop() {
    this.running = false;
    if (!this.frameId) return;
    this.win!.cancelAnimationFrame(this.frameId);
    this.frameId = 0;
  }

  private teardown() {
    if (!this.browser) return;
    this.stopLoop();
    if (this.scrollQueued) this.win!.cancelAnimationFrame(this.scrollQueued);
    this.win!.removeEventListener('scroll', this.onScrollEvent);
    this.win!.removeEventListener('resize', this.queueScroll);
    this.scrollCallbacks.clear();
    this.frameCallbacks.clear();
  }
}
