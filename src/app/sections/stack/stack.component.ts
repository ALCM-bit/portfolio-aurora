import { Component } from '@angular/core';
import { skillLevelLabel, skillLevelWidth, stack, stackSection } from '../../content';
import { RevealDirective } from '../../directives/reveal.directive';
import { SpotlightDirective } from '../../directives/spotlight.directive';
import { SpyDirective } from '../../directives/spy.directive';
import { LocalizePipe } from '../../shared/localize.pipe';
import { SectionHeader } from '../../shared/section-header/section-header.component';

/** Atraso da barra na linha `index` da coluna: .15 s mais .09 s por linha, em centésimos. */
export function barDelay(index: number): string {
  return `${Math.round((0.15 + index * 0.09) * 100) / 100}s`;
}

/**
 * Stack (DESIGN §4.7): três colunas de ferramentas com o nível do currículo. A barra de cada linha
 * vai até 34, 67 ou 100 % e, abaixo da dobra, cresce em sequência quando a coluna aparece.
 */
@Component({
  selector: 'app-stack',
  imports: [LocalizePipe, RevealDirective, SectionHeader, SpotlightDirective, SpyDirective],
  templateUrl: './stack.component.html',
  styleUrl: './stack.component.css',
})
export class Stack {
  protected readonly heading = stackSection;
  protected readonly columns = stack.map((column) => ({
    ...column,
    skills: column.skills.map((skill, i) => ({
      name: skill.name,
      label: skillLevelLabel[skill.level],
      width: skillLevelWidth[skill.level],
      delay: barDelay(i),
    })),
  }));
}
