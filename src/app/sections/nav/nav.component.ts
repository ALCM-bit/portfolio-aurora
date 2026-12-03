import { Component, inject } from '@angular/core';
import { nav, navLabels, profile } from '../../content';
import { LANG, pagePath, sectionHref } from '../../core/lang';
import { ScrollSpyService } from '../../core/scroll-spy.service';
import { ThemeService } from '../../core/theme.service';
import { LocalizePipe } from '../../shared/localize.pipe';

/** Menu em pílula fixa no topo (DESIGN §4.1): logo, seções, contato, idioma e botão de tema. */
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
  private readonly lang = inject(LANG);
  /** Link para a outra versão: no idioma de destino, com o código visível no início do nome acessível. */
  protected readonly other = (() => {
    const toEn = this.lang === 'pt';
    const target = toEn ? navLabels.language.toEn : navLabels.language.toPt;
    const tag = toEn ? 'en' : 'pt-BR';
    const text = toEn ? target.label.en : target.label.pt;
    return {
      href: pagePath(toEn ? 'en' : 'pt'),
      lang: tag,
      code: target.code,
      label: `${target.code}, ${text}`,
    };
  })();

  /** Link para uma seção da página do idioma atual. */
  protected href(id: string): string {
    return sectionHref(this.lang, id);
  }
}
