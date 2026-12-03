import { Component, inject } from '@angular/core';
import { LANG, sectionHref } from '../../core/lang';
import { profile } from '../../content';
import { SpyDirective } from '../../directives/spy.directive';
import { AuroraCanvas } from '../../shared/aurora-canvas/aurora-canvas.component';
import { LocalizePipe, localize } from '../../shared/localize.pipe';

/** Abertura da página (DESIGN §4.2): aurora, selo, nome, frase que gira, fatos e selo giratório. */
@Component({
  selector: 'app-hero',
  imports: [AuroraCanvas, SpyDirective, LocalizePipe],
  templateUrl: './hero.component.html',
  styleUrl: './hero.component.css',
})
export class Hero {
  protected readonly profile = profile;
  /** `null` em content/profile.ts tira o selo. */
  protected readonly availability = profile.availability;
  /** Primeira palavra do nome na 1ª linha; o resto, em itálico, na 2ª. */
  protected readonly name = splitName(profile.name);
  /** Os quatro finais e o primeiro de novo, para o giro voltar ao começo sem salto. */
  protected readonly rotating = [...profile.pitchRotating, profile.pitchRotating[0]];
  /** Comprimento do texto do selo no círculo (ver `badgeTextLength`). */
  protected readonly badgeTextLength: number;
  /** `/#sobre` ou `/en#sobre`: o `<base href="/">` faria um `#sobre` solto sair de `/en`. */
  protected readonly toAbout: string;
  /** Referência do `textPath` ao caminho do selo, pela mesma razão. */
  protected readonly badgePath: string;

  constructor() {
    const lang = inject(LANG);
    this.badgeTextLength = badgeTextLength(localize(profile.scrollBadge.text, lang));
    this.toAbout = sectionHref(lang, 'sobre');
    this.badgePath = sectionHref(lang, 'bp');
  }
}

/** Raio do caminho do selo: `<path id="bp">` em hero.component.html. */
const BADGE_RADIUS = 46;

/**
 * `textLength` do texto do selo. Sem ele, as letras arredondadas para pixels inteiros (telas 1x)
 * passam do fim do círculo e o `textPath` corta o fim do texto. O espaço final não é desenhado
 * (o SVG apaga), mas conta aqui: assim a emenda entre o fim e o começo tem a mesma folga das outras.
 */
export function badgeTextLength(text: string): number {
  const all = Array.from(text.normalize('NFC')).length;
  const drawn = Array.from(text.trimEnd().normalize('NFC')).length;
  const circle = 2 * Math.PI * BADGE_RADIUS;
  return Math.round(((circle * drawn) / all) * 10) / 10;
}

function splitName(name: string): { first: string; rest: string } {
  const [first, ...rest] = name.split(' ');
  return { first, rest: rest.join(' ') };
}
