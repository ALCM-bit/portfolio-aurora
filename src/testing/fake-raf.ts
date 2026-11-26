/** requestAnimationFrame controlável: os quadros só rodam quando o teste chama frame(). */
export interface FakeRaf {
  /** Avança o relógio em `ms` e roda os callbacks pendentes. */
  frame(ms?: number): void;
  /** Callbacks esperando o próximo quadro. */
  pending(): number;
  /** Total de pedidos de quadro feitos até agora. */
  requested(): number;
  restore(): void;
}

export function installFakeRaf(): FakeRaf {
  const original = { raf: window.requestAnimationFrame, caf: window.cancelAnimationFrame };
  let queue = new Map<number, FrameRequestCallback>();
  let lastId = 0;
  let requests = 0;
  let now = 0;
  window.requestAnimationFrame = (callback: FrameRequestCallback) => {
    requests++;
    queue.set(++lastId, callback);
    return lastId;
  };
  window.cancelAnimationFrame = (id: number) => {
    queue.delete(id);
  };
  return {
    frame(ms = 16) {
      now += ms;
      const due = [...queue.values()];
      queue = new Map();
      due.forEach((callback) => callback(now));
    },
    pending: () => queue.size,
    requested: () => requests,
    restore() {
      window.requestAnimationFrame = original.raf;
      window.cancelAnimationFrame = original.caf;
    },
  };
}
