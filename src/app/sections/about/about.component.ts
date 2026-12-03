import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import {
  aboutEyebrow,
  aboutStatement,
  clockCard,
  education,
  metrics,
  now,
  principles,
} from '../../content';
import { LANG } from '../../core/lang';
import { litWords } from '../../core/motion-math';
import { MotionService } from '../../core/motion.service';
import { ScrollService } from '../../core/scroll.service';
import { CountUpDirective } from '../../directives/count-up.directive';
import { RevealDirective } from '../../directives/reveal.directive';
import { SpotlightDirective } from '../../directives/spotlight.directive';
import { SpyDirective } from '../../directives/spy.directive';
import { Clock } from '../../shared/clock/clock.component';
import { localize, LocalizePipe } from '../../shared/localize.pipe';
import { splitStatement } from './statement';

/**
 * Sobre (DESIGN §4.4): frase que acende palavra por palavra com a rolagem, e o bento.
 * As palavras já saem separadas no prerender. Só o navegador, sem reduced motion, escurece a frase
 * (`dim`) e acende (`lit`) as palavras conforme ela sobe na tela.
 */
@Component({
  selector: 'app-about',
  imports: [
    Clock,
    CountUpDirective,
    LocalizePipe,
    RevealDirective,
    SpotlightDirective,
    SpyDirective,
  ],
  templateUrl: './about.component.html',
  styleUrl: './about.component.css',
})
export class About {
  protected readonly eyebrow = aboutEyebrow;
  private readonly lang = inject(LANG);
  protected readonly statement = splitStatement(
    aboutStatement.map((segment) => ({
      text: localize(segment.text, this.lang),
      emphasis: segment.emphasis,
    })),
  );
  protected readonly now = now;
  protected readonly metrics = metrics;
  protected readonly clockCard = clockCard;
  protected readonly education = education;
  protected readonly principles = principles;

  private readonly motion = inject(MotionService);
  private readonly say = viewChild.required<ElementRef<HTMLElement>>('say');
  private readonly started = signal(false);
  protected readonly dim = computed(() => this.started() && !this.motion.reduced());
  /** Quantas palavras acenderam (fracionário: acendem as de índice menor). */
  protected readonly lit = signal(0);

  constructor() {
    const doc = inject(DOCUMENT);
    const scroll = inject(ScrollService);
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      const update = () => {
        const r = this.say().nativeElement.getBoundingClientRect();
        this.lit.set(litWords(r.top, r.height, doc.defaultView!.innerHeight, this.statement.count));
      };
      update();
      this.started.set(true);
      destroyRef.onDestroy(scroll.onScroll(update));
    });
  }
}
