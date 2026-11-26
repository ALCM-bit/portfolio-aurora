import { Component } from '@angular/core';
import { Nav } from './sections/nav/nav.component';
import { CursorRing } from './shared/cursor-ring/cursor-ring.component';
import { ScrollProgress } from './shared/scroll-progress/scroll-progress.component';

@Component({
  selector: 'app-root',
  imports: [ScrollProgress, CursorRing, Nav],
  templateUrl: './app.component.html',
})
export class App {}
