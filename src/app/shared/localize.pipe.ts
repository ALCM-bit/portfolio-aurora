import { Pipe, PipeTransform, inject } from '@angular/core';
import { LANG, type Lang } from '../core/lang';
import type { LocalizedText } from '../content/types';

/** O texto no idioma pedido. Temporário: sem `en`, cai no português (o `??` sai quando o inglês estiver completo). */
export function localize(value: LocalizedText, lang: Lang): string {
  return value[lang] ?? value.pt;
}

/** Mostra um LocalizedText no idioma da página (token `LANG`). */
@Pipe({ name: 'localize' })
export class LocalizePipe implements PipeTransform {
  private readonly lang = inject(LANG);

  transform(value: LocalizedText): string {
    return localize(value, this.lang);
  }
}
