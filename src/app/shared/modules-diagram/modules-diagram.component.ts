import { Component, input } from '@angular/core';
import type { ModulesDiagram as ModulesData } from '../../content';
import { LocalizePipe } from '../localize.pipe';

/** Quando cada módulo acende (a cada 1,2 s), casado por índice; o último é o webhook do pagamento. */
const DELAYS = ['0s', '1.2s', '2.4s', '3.6s', '4.8s'];

/** Diagrama do Controle de pedidos (animação 23): os módulos acendem em sequência a cada 6 s. */
@Component({
  selector: 'app-modules-diagram',
  imports: [LocalizePipe],
  templateUrl: './modules-diagram.component.html',
  styleUrl: './modules-diagram.component.css',
})
export class ModulesDiagram {
  readonly diagram = input.required<ModulesData>();
  protected readonly delays = DELAYS;
}
