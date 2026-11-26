import { Component, input } from '@angular/core';
import type { SectionHeading } from '../../content';
import { RevealDirective } from '../../directives/reveal.directive';
import { LocalizePipe } from '../localize.pipe';

/**
 * Cabeçalho das seções Experiência, Projetos e Stack: rótulo, título grande com ênfase e
 * introdução opcional. Abaixo da dobra, o título sobe por trás de uma máscara (DESIGN §5).
 */
@Component({
  selector: 'app-section-header',
  imports: [LocalizePipe, RevealDirective],
  templateUrl: './section-header.component.html',
  styleUrl: './section-header.component.css',
})
export class SectionHeader {
  readonly heading = input.required<SectionHeading>();
}
