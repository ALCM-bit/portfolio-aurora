import { Component, afterNextRender } from '@angular/core';
import { inject as injectAnalytics } from '@vercel/analytics';
import { About } from './sections/about/about.component';
import { Bands } from './sections/bands/bands.component';
import { Experience } from './sections/experience/experience.component';
import { Projects } from './sections/projects/projects.component';
import { Stack } from './sections/stack/stack.component';
import { Contact } from './sections/contact/contact.component';
import { Hero } from './sections/hero/hero.component';
import { Nav } from './sections/nav/nav.component';
import { CursorRing } from './shared/cursor-ring/cursor-ring.component';
import { ScrollProgress } from './shared/scroll-progress/scroll-progress.component';

@Component({
  selector: 'app-root',
  imports: [
    ScrollProgress,
    CursorRing,
    Nav,
    Hero,
    Bands,
    About,
    Experience,
    Projects,
    Stack,
    Contact,
  ],
  templateUrl: './app.component.html',
})
export class App {
  constructor() {
    // Vercel Web Analytics (sem cookies): só no navegador, depois da primeira pintura.
    // Em produção carrega /_vercel/insights/script.js; em ng serve e nos testes, o script de depuração.
    afterNextRender(() => injectAnalytics());
  }
}
