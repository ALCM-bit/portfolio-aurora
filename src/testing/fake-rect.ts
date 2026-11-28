/**
 * O jsdom não faz layout (getBoundingClientRect devolve zeros). Este stub lê a caixa dos atributos
 * data-top, data-left, data-width e data-height do elemento. A janela do jsdom tem 1024 × 768.
 */
export function stubRects(): { restore(): void } {
  const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: HTMLElement,
  ) {
    const read = (key: string, fallback: number) => Number(this.dataset[key] ?? fallback);
    const top = read('top', 0);
    const left = read('left', 0);
    const width = read('width', 100);
    const height = read('height', 100);
    return {
      top,
      left,
      width,
      height,
      x: left,
      y: top,
      right: left + width,
      bottom: top + height,
      toJSON: () => ({}),
    } as DOMRect;
  });
  return { restore: () => spy.mockRestore() };
}

/** Define window.scrollY (somente leitura no jsdom). */
export function setScrollY(y: number): void {
  Object.defineProperty(window, 'scrollY', { value: y, configurable: true });
}
