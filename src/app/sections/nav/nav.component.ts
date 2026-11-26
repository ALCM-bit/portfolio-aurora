import { Component, inject } from '@angular/core';
import { nav, navLabels, profile } from '../../content';
import { ScrollSpyService } from '../../core/scroll-spy.service';
import { ThemeService } from '../../core/theme.service';
import { LocalizePipe } from '../../shared/localize.pipe';

/** Menu em pílula fixa no topo (DESIGN §4.1): logo, seções, contato e botão de tema. */
@Component({
  selector: 'app-nav',
  imports: [LocalizePipe],
  templateUrl: './nav.component.html',
  styleUrl: './nav.component.css',
})
export class Nav {
  protected readonly items = nav;
  protected readonly labels = navLabels;
  protected readonly initials = profile.initials;
  protected readonly theme = inject(ThemeService);
  protected readonly spy = inject(ScrollSpyService);
}
