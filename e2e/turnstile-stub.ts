import type { Page, Route } from '@playwright/test';

/** Tudo que o navegador pede ao Cloudflare Turnstile; os testes nunca vão à rede. */
export const TURNSTILE_URL = 'https://challenges.cloudflare.com/**';

/**
 * Script falso do Turnstile: `render` entrega um token logo em seguida, e `reset` entrega outro
 * (o token é de uso único). Grava as chamadas em `window.turnstileCalls` para os testes conferirem.
 */
const STUB = `
(() => {
  let n = 0;
  const calls = (window.turnstileCalls = []);
  const widgets = {};
  window.turnstile = {
    render(el, options) {
      calls.push('render');
      const id = 'w' + ++n;
      widgets[id] = options;
      setTimeout(() => options.callback('e2e-token-' + n), 0);
      return id;
    },
    reset(id) {
      calls.push('reset');
      setTimeout(() => widgets[id].callback('e2e-token-' + ++n), 0);
    },
  };
})();
`;

/** Responde ao script do Turnstile com o falso; com `fail`, a requisição falha (bloqueador, rede). */
export async function stubTurnstile(page: Page, opts: { fail?: boolean } = {}): Promise<void> {
  await page.unroute(TURNSTILE_URL);
  await page.route(TURNSTILE_URL, (route: Route) =>
    opts.fail
      ? route.abort('blockedbyclient')
      : route.fulfill({ contentType: 'text/javascript', body: STUB }),
  );
}

/**
 * Simula a função /api/contact com `status` e `body`; devolve uma função que lista os corpos recebidos.
 * `delayMs` segura a resposta (para testar o estado "Enviando…" e o clique duplo).
 */
export async function stubContactApi(
  page: Page,
  status: number,
  body: unknown = status === 202 ? { ok: true } : { ok: false },
  delayMs = 0,
): Promise<() => unknown[]> {
  const received: unknown[] = [];
  await page.route('**/api/contact', async (route) => {
    received.push(route.request().postDataJSON());
    if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs));
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });
  return () => received;
}
