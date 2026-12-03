import { readFileSync } from 'node:fs';
import { test as base, type Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * Cabeçalhos de segurança do vercel.json (SPEC §12), que o scripts/serve-dist.mjs aplica como a Vercel.
 * O Chromium registra cada violação de CSP como console.error e a fixture reprova qualquer erro,
 * então todos os testes e2e conferem o CSP; aqui ficam os casos que dependem dele de propósito.
 */

const ANALYTICS = '/_vercel/insights/script.js';
const TOGGLE = 'Alternar entre tema claro e escuro';

/** Diretivas do CSP: nome → fontes. */
function directives(csp: string): Map<string, string[]> {
  return new Map(
    csp
      .split(';')
      .map((part) => part.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...sources]) => [name, sources]),
  );
}

/** Guarda as violações de CSP da página (evento securitypolicyviolation) e devolve como lê-las. */
async function recordViolations(page: Page): Promise<() => Promise<string[]>> {
  await page.addInitScript(() => {
    const list: string[] = [];
    Object.assign(window, { cspViolations: list });
    document.addEventListener('securitypolicyviolation', (e) =>
      list.push(`${e.effectiveDirective} ${e.blockedURI}`),
    );
  });
  return () =>
    page.evaluate(() => (window as unknown as { cspViolations: string[] }).cspViolations);
}

base(
  'como a Vercel, o servidor comprime texto com brotli (ou gzip) e deixa os binários como estão',
  async ({ request }) => {
    const get = (path: string, encoding: string) =>
      request.get(path, { headers: { 'accept-encoding': encoding } });
    const brotli = await get('/', 'br');
    expect(brotli.headers()['content-encoding']).toBe('br');
    expect(brotli.headers()['vary']).toBe('accept-encoding');
    expect(await brotli.text()).toBe(readFileSync('dist/portfolio/browser/index.html', 'utf8'));
    expect((await get('/', 'gzip')).headers()['content-encoding']).toBe('gzip');
    expect((await get('/', 'identity')).headers()['content-encoding']).toBeUndefined();
    expect((await get('/og-image.png', 'br')).headers()['content-encoding']).toBeUndefined();
  },
);

base('a página e os arquivos saem com os cabeçalhos de segurança', async ({ request }) => {
  for (const path of ['/', '/en', '/robots.txt', '/og-image.png']) {
    const headers = (await request.get(path)).headers();
    expect(headers['strict-transport-security'], path).toBe('max-age=63072000; includeSubDomains');
    expect(headers['x-content-type-options'], path).toBe('nosniff');
    expect(headers['x-frame-options'], path).toBe('DENY');
    expect(headers['referrer-policy'], path).toBe('strict-origin-when-cross-origin');
    expect(headers['permissions-policy'], path).toBe(
      'camera=(), microphone=(), geolocation=(), payment=(), usb=()',
    );
    expect(headers['content-security-policy'], path).toContain("default-src 'self'");
  }
});

const TURNSTILE = 'https://challenges.cloudflare.com';

base(
  'o CSP só libera o próprio site e o Turnstile, e script inline só com hash',
  async ({ request }) => {
    const csp = directives((await request.get('/')).headers()['content-security-policy'] ?? '');
    expect(csp.get('default-src')).toEqual(["'self'"]);
    expect(csp.get('style-src')).toEqual(["'self'", "'unsafe-inline'"]); // estilos dos componentes e o CSS crítico
    expect(csp.get('img-src')).toEqual(["'self'", 'data:']); // o grão do hero é um SVG em data:
    expect(csp.get('font-src')).toEqual(["'self'"]);
    expect(csp.get('connect-src')).toEqual(["'self'"]);
    expect(csp.get('object-src')).toEqual(["'none'"]);
    expect(csp.get('base-uri')).toEqual(["'self'"]);
    expect(csp.get('form-action')).toEqual(["'self'"]);
    expect(csp.get('frame-ancestors')).toEqual(["'none'"]);
    // O widget do Turnstile (fase 1.3): o script e o iframe dele, nada mais.
    expect(csp.get('frame-src')).toEqual([TURNSTILE]);
    for (const [name, sources] of csp) {
      if (name !== 'script-src' && name !== 'frame-src')
        expect(sources, name).not.toContain(TURNSTILE);
    }
    const [self, turnstile, ...hashes] = csp.get('script-src') ?? [];
    expect(self).toBe("'self'");
    expect(turnstile).toBe(TURNSTILE);
    expect(hashes.length).toBeGreaterThan(0);
    for (const hash of hashes) expect(hash).toMatch(/^'sha256-[A-Za-z0-9+/]{43}='$/);
  },
);

test('com o CSP, os scripts inline rodam e a página funciona sem violações', async ({ page }) => {
  const violations = await recordViolations(page);
  await page.addInitScript(() => localStorage.setItem('aurora-theme', 'light'));
  await page.goto('/');

  // script do tema no <head>
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  // script do CSS crítico: troca o media="print" da folha de estilos completa (com JS, o <noscript> não vira elemento)
  await expect(page.locator('link[rel="stylesheet"][href^="styles-"]')).toHaveAttribute(
    'media',
    'all',
  );
  // contrato de eventos e hidratação: o clique troca o tema
  await page.getByRole('button', { name: TOGGLE }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.locator('#contato').scrollIntoViewIfNeeded();
  await expect(page.locator('#contato h2')).toBeVisible();

  expect(await violations()).toEqual([]);
});

base(
  'o CSP bloqueia um script inline fora da lista (controle do teste acima)',
  async ({ page }) => {
    const violations = await recordViolations(page);
    await page.goto('/');
    await page.evaluate(() => {
      const script = document.createElement('script');
      script.textContent = 'window.injected = true';
      document.head.append(script);
    });
    await expect.poll(violations).toContain('script-src-elem inline');
    expect(await page.evaluate(() => 'injected' in window)).toBe(false);
  },
);

test('o Web Analytics da Vercel entra uma vez, pelo navegador', async ({ page }) => {
  const request = page.waitForRequest((r) => new URL(r.url()).pathname === ANALYTICS);
  await page.goto('/');
  expect((await (await request).response())?.status()).toBe(200);
  await expect(page.locator(`script[src="${ANALYTICS}"]`)).toHaveCount(1);
});

test('a página não grava cookie ao carregar, trocar o tema ou rolar até o fim (SPEC §12)', async ({
  page,
  context,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: TOGGLE }).click();
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.locator('#contato .foot')).toBeInViewport();
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => document.cookie)).toBe('');
});
