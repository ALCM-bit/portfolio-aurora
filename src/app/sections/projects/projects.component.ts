import {
  afterNextRender,
  afterRenderEffect,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  viewChildren,
} from '@angular/core';
import { projects, projectsSection } from '../../content';
import { injectMediaQuery } from '../../core/browser';
import { deckDepth } from '../../core/motion-math';
import { MotionService } from '../../core/motion.service';
import { ScrollService } from '../../core/scroll.service';
import { RevealDirective } from '../../directives/reveal.directive';
import { SpyDirective } from '../../directives/spy.directive';
import { LocalizePipe } from '../../shared/localize.pipe';
import { ModulesDiagram } from '../../shared/modules-diagram/modules-diagram.component';
import { OrbitDiagram } from '../../shared/orbit-diagram/orbit-diagram.component';
import { PipelineDiagram } from '../../shared/pipeline-diagram/pipeline-diagram.component';
import { SectionHeader } from '../../shared/section-header/section-header.component';

/** Onde os cartões ficam sticky e se empilham: o mesmo @media do CSS deste componente. */
export const DECK_QUERY = '(min-width: 901px) and (min-height: 740px)';

/**
 * Projetos (DESIGN §4.6): deck de cartões, cada um com o seu diagrama. No breakpoint do sticky e sem
 * reduced motion, o cartão de trás encolhe até 94 % e escurece até 50 % conforme o próximo sobe por
 * cima dele (animação 20). Fora disso, os cartões ficam sem transform e sem filter.
 */
@Component({
  selector: 'app-projects',
  imports: [
    LocalizePipe,
    ModulesDiagram,
    OrbitDiagram,
    PipelineDiagram,
    RevealDirective,
    SectionHeader,
    SpyDirective,
  ],
  templateUrl: './projects.component.html',
  styleUrl: './projects.component.css',
})
export class Projects {
  protected readonly heading = projectsSection;
  protected readonly projects = projects;

  private readonly cards = viewChildren<ElementRef<HTMLElement>>('card');
  private readonly sticky = injectMediaQuery(DECK_QUERY);
  private readonly motion = inject(MotionService);

  constructor() {
    const scroll = inject(ScrollService);
    const destroyRef = inject(DestroyRef);
    // Recalcula a cada rolagem (e resize) e depois do render em que o breakpoint ou o reduced motion mudou.
    afterRenderEffect(() => this.stack());
    afterNextRender(() => destroyRef.onDestroy(scroll.onScroll(() => this.stack())));
  }

  private stack(): void {
    const cards = this.cards().map((ref) => ref.nativeElement);
    const on = this.sticky() && !this.motion.reduced();
    // Lê todas as caixas antes de escrever qualquer estilo.
    const depths = cards.map((card, i) => {
      const next = cards[i + 1];
      if (!on || !next) return null;
      const box = card.getBoundingClientRect();
      return deckDepth(box.top, box.height, next.getBoundingClientRect().top);
    });
    cards.forEach((card, i) => {
      const inner = card.firstElementChild as HTMLElement;
      const k = depths[i];
      inner.style.transform = k === null ? '' : `scale(${1 - 0.06 * k})`;
      inner.style.filter = k === null ? '' : `brightness(${1 - 0.5 * k})`;
    });
  }
}
