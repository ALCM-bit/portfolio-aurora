/** IntersectionObserver controlável (o jsdom não tem): o teste diz quando um elemento entra na tela. */
export interface FakeIntersection {
  enter(el: Element): void;
  leave(el: Element): void;
  observing(el: Element): boolean;
  rootMarginOf(el: Element): string | undefined;
  restore(): void;
}

export function installFakeIntersectionObserver(): FakeIntersection {
  const observers = new Set<FakeObserver>();

  class FakeObserver {
    readonly root = null;
    readonly rootMargin: string;
    readonly thresholds = [0];
    readonly targets = new Set<Element>();

    constructor(
      private readonly callback: IntersectionObserverCallback,
      options?: IntersectionObserverInit,
    ) {
      this.rootMargin = options?.rootMargin ?? '0px';
      observers.add(this);
    }
    observe(el: Element) {
      this.targets.add(el);
    }
    unobserve(el: Element) {
      this.targets.delete(el);
    }
    disconnect() {
      this.targets.clear();
      observers.delete(this);
    }
    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
    fire(el: Element, isIntersecting: boolean) {
      if (!this.targets.has(el)) return;
      const entry = { target: el, isIntersecting, intersectionRatio: isIntersecting ? 1 : 0 };
      this.callback([entry as IntersectionObserverEntry], this as unknown as IntersectionObserver);
    }
  }

  const original = window.IntersectionObserver;
  window.IntersectionObserver = FakeObserver as unknown as typeof IntersectionObserver;
  const watching = (el: Element) => [...observers].filter((o) => o.targets.has(el));
  return {
    enter: (el) => watching(el).forEach((o) => o.fire(el, true)),
    leave: (el) => watching(el).forEach((o) => o.fire(el, false)),
    observing: (el) => watching(el).length > 0,
    rootMarginOf: (el) => watching(el)[0]?.rootMargin,
    restore() {
      window.IntersectionObserver = original;
    },
  };
}
