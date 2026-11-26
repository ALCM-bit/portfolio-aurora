import { Pipe, PipeTransform } from '@angular/core';
import type { LocalizedText } from '../content/types';

/** Mostra um LocalizedText no idioma da página. Na v1 o site só tem português. */
@Pipe({ name: 'localize' })
export class LocalizePipe implements PipeTransform {
  transform(value: LocalizedText): string {
    return value.pt;
  }
}
