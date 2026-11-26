import { Component } from '@angular/core';
import { profile } from '../../content';
import { SpyDirective } from '../../directives/spy.directive';
import { AuroraCanvas } from '../../shared/aurora-canvas/aurora-canvas.component';
import { LocalizePipe } from '../../shared/localize.pipe';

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
}

function splitName(name: string): { first: string; rest: string } {
  const [first, ...rest] = name.split(' ');
  return { first, rest: rest.join(' ') };
}
