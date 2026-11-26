import { Injectable } from '@angular/core';
import { injectMediaQuery } from './browser';

export const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
/** Mouse ou trackpad: cursor, luz nos cartões e botão magnético só existem aqui. */
export const FINE_POINTER_QUERY = '(hover: hover) and (pointer: fine)';

/** Preferências de movimento e de ponteiro. No prerender as duas valem false. */
@Injectable({ providedIn: 'root' })
export class MotionService {
  readonly reduced = injectMediaQuery(REDUCED_MOTION_QUERY);
  readonly finePointer = injectMediaQuery(FINE_POINTER_QUERY);
}
