import { Component, computed, input } from '@angular/core';
import type { PipelineDiagram as PipelineData } from '../../content';
import { LocalizePipe } from '../localize.pipe';

/** Serpentina de reference/aurora.html (viewBox 400 × 340). */
const PATH = 'M56 90H344V200H56V310H200';

interface NodeGeometry {
  /** Centro do nó. */
  readonly x: number;
  readonly y: number;
  /** Onde fica o título; o serviço vai 16 px abaixo. */
  readonly tx: number;
  readonly ty: number;
  /** Quando o traço que corre o caminho (6 s por volta) chega ao nó. */
  readonly d: string;
  /** Texto à direita do nó, alinhado pelo começo. */
  readonly start?: boolean;
}

/** Geometria do protótipo, casada por índice com as etapas do conteúdo. */
const NODES: readonly NodeGeometry[] = [
  { x: 56, y: 90, tx: 56, ty: 50, d: '0s' },
  { x: 200, y: 90, tx: 200, ty: 50, d: '.86s' },
  { x: 344, y: 90, tx: 344, ty: 50, d: '1.73s' },
  { x: 344, y: 200, tx: 344, ty: 240, d: '2.39s' },
  { x: 200, y: 200, tx: 200, ty: 240, d: '3.25s' },
  { x: 56, y: 200, tx: 56, ty: 158, d: '4.12s' },
  { x: 200, y: 310, tx: 226, ty: 308, d: '5.64s', start: true },
];

/** Diagrama do ProcessaVideo (animação 21): as etapas acendem conforme o traço passa por elas. */
@Component({
  selector: 'app-pipeline-diagram',
  imports: [LocalizePipe],
  templateUrl: './pipeline-diagram.component.html',
  styleUrl: './pipeline-diagram.component.css',
})
export class PipelineDiagram {
  readonly diagram = input.required<PipelineData>();
  protected readonly path = PATH;
  protected readonly nodes = computed(() =>
    this.diagram().steps.map((step, i) => ({ ...NODES[i], ...step })),
  );
}
