import { Component, input } from '@angular/core';
import type { OrbitDiagram as OrbitData } from '../../content';
import { LocalizePipe } from '../localize.pipe';

/** Ângulo de cada adaptador na órbita, casado por índice com o conteúdo (como no protótipo). */
const ANGLES = ['0deg', '90deg', '180deg', '270deg'];

/** Diagrama do SlimeGoals (animação 22): o anel gira, os adaptadores orbitam sem girar o texto, o Core respira. */
@Component({
  selector: 'app-orbit-diagram',
  imports: [LocalizePipe],
  templateUrl: './orbit-diagram.component.html',
  styleUrl: './orbit-diagram.component.css',
})
export class OrbitDiagram {
  readonly diagram = input.required<OrbitData>();
  protected readonly angles = ANGLES;
}
