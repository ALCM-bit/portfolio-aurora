import { PLATFORM_ID } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { Clock, formatClock } from './clock.component';

describe('formatClock', () => {
  it('mostra a hora de São Paulo com dois dígitos', () => {
    expect(formatClock(new Date('2026-01-01T12:05:00Z'))).toEqual({ h: '09', m: '05' });
  });

  it('meia-noite sai como 00, não 24', () => {
    expect(formatClock(new Date('2026-01-01T03:00:00Z'))).toEqual({ h: '00', m: '00' });
  });
});

describe('Clock', () => {
  // Só o relógio do componente é falso: o agendador do Angular continua com setTimeout de verdade.
  beforeEach(() => vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] }));

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.useRealTimers();
  });

  async function render(): Promise<ComponentFixture<Clock>> {
    const fixture = TestBed.createComponent(Clock);
    await fixture.whenStable();
    return fixture;
  }

  it('no navegador, mostra a hora local e atualiza a cada 20 s', async () => {
    vi.setSystemTime(new Date('2026-01-01T12:05:50Z'));
    const f = await render();
    expect(f.nativeElement.textContent).toBe('09:05');
    vi.advanceTimersByTime(19_999);
    await f.whenStable();
    expect(f.nativeElement.textContent).toBe('09:05');
    vi.advanceTimersByTime(1);
    await f.whenStable();
    expect(f.nativeElement.textContent).toBe('09:06');
  });

  it('para de atualizar quando sai da página', async () => {
    const f = await render();
    expect(vi.getTimerCount()).toBe(1);
    f.destroy();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('no prerender, sai --:-- e nada roda', async () => {
    const server = globalThis as { ngServerMode?: boolean };
    server.ngServerMode = true;
    try {
      TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
      const f = await render();
      const host: HTMLElement = f.nativeElement;
      expect(host.textContent).toBe('--:--');
      expect(host.querySelector('span')?.textContent).toBe(':');
      expect(host.classList).toContain('clock');
      expect(vi.getTimerCount()).toBe(0);
    } finally {
      delete server.ngServerMode;
    }
  });
});
