import { Pipe, PipeTransform } from '@angular/core';
import type { LocalizedText } from '../content/types';

/** O texto no idioma da página. Na v1 o site só tem português. */
export function localize(value: LocalizedText): string {
  return value.pt;
}

/** Mostra um LocalizedText no idioma da página (ver `localize`). */
@Pipe({ name: 'localize' })
export class LocalizePipe implements PipeTransform {
  transform(value: LocalizedText): string {
    return localize(value);
  }
}
