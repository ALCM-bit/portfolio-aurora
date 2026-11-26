import { Component } from '@angular/core';
import { Bands } from './sections/bands/bands.component';
import { Hero } from './sections/hero/hero.component';
import { Nav } from './sections/nav/nav.component';
import { CursorRing } from './shared/cursor-ring/cursor-ring.component';
import { ScrollProgress } from './shared/scroll-progress/scroll-progress.component';

@Component({
  selector: 'app-root',
  imports: [ScrollProgress, CursorRing, Nav, Hero, Bands],
  templateUrl: './app.component.html',
})
export class App {}
