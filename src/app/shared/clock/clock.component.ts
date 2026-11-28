import { afterNextRender, Component, DestroyRef, inject, signal } from '@angular/core';

export interface ClockTime {
  readonly h: string;
  readonly m: string;
}

let format: Intl.DateTimeFormat | undefined;

/** Hora e minuto em São Paulo (UTC−3), com dois dígitos e de 00 a 23. */
export function formatClock(date: Date): ClockTime {
  format ??= new Intl.DateTimeFormat('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  });
  const parts = format.formatToParts(date);
  const part = (type: 'hour' | 'minute') => parts.find((p) => p.type === type)?.value ?? '--';
  return { h: part('hour'), m: part('minute') };
}

/**
 * Relógio do cartão de São Paulo. O prerender sai com "--:--"; no navegador mostra a hora local
 * e atualiza a cada 20 s, como o protótipo.
 */
@Component({
  selector: 'app-clock',
  template: '{{ time().h }}<span>:</span>{{ time().m }}',
  styleUrl: './clock.component.css',
  host: { class: 'clock' },
})
export class Clock {
  protected readonly time = signal<ClockTime>({ h: '--', m: '--' });

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const tick = () => this.time.set(formatClock(new Date()));
      tick();
      const id = setInterval(tick, 20_000);
      destroyRef.onDestroy(() => clearInterval(id));
    });
  }
}
