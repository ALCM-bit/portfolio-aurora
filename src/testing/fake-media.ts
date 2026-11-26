/**
 * matchMedia controlável para testes (o jsdom não implementa matchMedia).
 * Instala em window.matchMedia e devolve um controle para mudar consultas e disparar `change`.
 */
export interface FakeMedia {
  set(query: string, matches: boolean): void;
  restore(): void;
}

export function installFakeMatchMedia(initial: Record<string, boolean> = {}): FakeMedia {
  const state = new Map(Object.entries(initial));
  const listeners = new Map<string, Set<(event: MediaQueryListEvent) => void>>();
  const original = window.matchMedia;

  window.matchMedia = ((query: string) => ({
    media: query,
    get matches() {
      return state.get(query) ?? false;
    },
    onchange: null,
    addEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
      if (!listeners.has(query)) listeners.set(query, new Set());
      listeners.get(query)!.add(cb);
    },
    removeEventListener: (_type: string, cb: (event: MediaQueryListEvent) => void) => {
      listeners.get(query)?.delete(cb);
    },
    addListener: () => undefined,
    removeListener: () => undefined,
    dispatchEvent: () => true,
  })) as unknown as typeof window.matchMedia;

  return {
    set(query, matches) {
      state.set(query, matches);
      listeners.get(query)?.forEach((cb) => cb({ matches, media: query } as MediaQueryListEvent));
    },
    restore() {
      window.matchMedia = original;
    },
  };
}
