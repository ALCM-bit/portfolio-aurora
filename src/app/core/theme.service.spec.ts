import { TestBed } from '@angular/core/testing';
import { DOCUMENT } from '@angular/common';
import { installFakeMatchMedia, FakeMedia } from '../../testing/fake-media';
import { LIGHT_SCHEME_QUERY, THEME_COLORS, THEME_STORAGE_KEY, ThemeService } from './theme.service';

describe('ThemeService', () => {
  let media: FakeMedia;
  let doc: Document;

  function addThemeColorMetas() {
    for (const scheme of ['dark', 'light'] as const) {
      const meta = doc.createElement('meta');
      meta.name = 'theme-color';
      meta.media = `(prefers-color-scheme: ${scheme})`;
      meta.content = THEME_COLORS[scheme];
      doc.head.appendChild(meta);
    }
  }

  beforeEach(() => {
    media = installFakeMatchMedia();
    doc = TestBed.inject(DOCUMENT);
    doc.documentElement.removeAttribute('data-theme');
    doc.head.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.remove());
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    media.restore();
  });

  it('segue o sistema quando não há escolha salva', () => {
    media.set(LIGHT_SCHEME_QUERY, true);
    const service = TestBed.inject(ThemeService);
    expect(service.choice()).toBeNull();
    expect(service.theme()).toBe('light');
  });

  it('usa escuro como padrão quando o sistema não pede claro', () => {
    const service = TestBed.inject(ThemeService);
    expect(service.theme()).toBe('dark');
  });

  it('lê a escolha que o script inline aplicou no <html>', () => {
    doc.documentElement.setAttribute('data-theme', 'light');
    const service = TestBed.inject(ThemeService);
    expect(service.choice()).toBe('light');
    expect(service.theme()).toBe('light');
  });

  it('acompanha a mudança do tema do sistema enquanto não há escolha', () => {
    const service = TestBed.inject(ThemeService);
    expect(service.theme()).toBe('dark');
    media.set(LIGHT_SCHEME_QUERY, true);
    expect(service.theme()).toBe('light');
  });

  it('toggle a partir do claro do sistema aplica e salva o escuro', () => {
    media.set(LIGHT_SCHEME_QUERY, true);
    const service = TestBed.inject(ThemeService);
    service.toggle();
    expect(service.theme()).toBe('dark');
    expect(service.choice()).toBe('dark');
    expect(doc.documentElement.getAttribute('data-theme')).toBe('dark');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('dark');
  });

  it('toggle alterna mesmo quando gravar no localStorage lança erro', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new DOMException('quota', 'QuotaExceededError');
    });
    const service = TestBed.inject(ThemeService);
    expect(() => service.toggle()).not.toThrow();
    expect(doc.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('toggle alterna mesmo quando o acesso ao localStorage é bloqueado', () => {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError');
    });
    const service = TestBed.inject(ThemeService);
    expect(() => service.toggle()).not.toThrow();
    expect(service.theme()).toBe('light');
  });

  it('toggle leva as duas metas theme-color para a cor do tema escolhido', () => {
    addThemeColorMetas();
    const service = TestBed.inject(ThemeService);
    service.toggle();
    const contents = [...doc.head.querySelectorAll('meta[name="theme-color"]')].map((m) =>
      m.getAttribute('content'),
    );
    expect(contents).toEqual(['#FBDAF7', '#FBDAF7']);
  });
});
