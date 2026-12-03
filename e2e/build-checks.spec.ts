import { expect, test } from '@playwright/test';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/**
 * Verificações que o `npm run build` roda depois do prerender (scripts/*.mjs).
 * Cada caso monta um dist/ falso em test-results e roda o script como o build roda; sem navegador.
 */

function run(
  script: string,
  env: Record<string, string> = {},
): { status: number | null; output: string } {
  const result = spawnSync(process.execPath, [join('scripts', script)], {
    env: { ...process.env, ...env },
    encoding: 'utf8',
  });
  return { status: result.status, output: result.stdout + result.stderr };
}

/** Cria os arquivos (caminho → conteúdo) numa pasta nova deste teste e devolve a pasta. */
function files(name: string, entries: Record<string, string>): string {
  const root = test.info().outputPath(name);
  for (const [path, content] of Object.entries(entries)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  }
  return root;
}

const sha256 = (code: string) =>
  `'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`;

test.describe('check-secrets', () => {
  // Montada em partes, para o formato de chave não ficar literal no repositório.
  const resendKey = ['re', 'Ab3dEf6h', 'Q'.repeat(24)].join('_');

  test('passa no dist do build', () => {
    const result = run('check-secrets.mjs');
    expect(result.status, result.output).toBe(0);
    expect(result.output).toContain('check-secrets:');
  });

  test('reprova uma chave da Resend e aponta o arquivo, sem mostrar a chave', () => {
    const dist = files('dist', {
      'browser/main-X1.js': `const k="${resendKey}";`,
      'browser/index.html': '<p>ok</p>',
    });
    const result = run('check-secrets.mjs', { DIST: dist });
    expect(result.status).toBe(1);
    expect(result.output).toContain(join('browser', 'main-X1.js'));
    expect(result.output).toContain('Resend');
    expect(result.output).not.toContain(resendKey);
  });

  test('reprova o nome de uma variável secreta da função', () => {
    for (const name of ['TURNSTILE_SECRET_KEY', 'RESEND_API_KEY', 'UPSTASH_REDIS_REST_TOKEN']) {
      const dist = files(name, { 'index.html': `<script>fetch(process.env.${name})</script>` });
      const result = run('check-secrets.mjs', { DIST: dist });
      expect(result.status, name).toBe(1);
      expect(result.output, name).toContain(`index.html`);
      expect(result.output, name).toContain(
        name.startsWith('TURNSTILE') ? 'TURNSTILE_SECRET' : name,
      );
    }
  });

  test('reprova o valor de uma variável secreta presente no ambiente, sem mostrar o valor', () => {
    const secrets = {
      RESEND_API_KEY: 'valor-falso-da-resend-123',
      TURNSTILE_SECRET_KEY: 'valor-falso-do-turnstile-456',
      UPSTASH_REDIS_REST_TOKEN: 'valor-falso-do-upstash-789',
    };
    for (const [name, value] of Object.entries(secrets)) {
      const dist = files(`valor-${name}`, { 'browser/main-Y2.js': `const t="${value}";` });
      const result = run('check-secrets.mjs', { DIST: dist, [name]: value });
      expect(result.status, name).toBe(1);
      expect(result.output, name).toContain(join('browser', 'main-Y2.js'));
      expect(result.output, name).toContain(name);
      expect(result.output, name).not.toContain(value);
    }
  });

  test('valor curto (menos de 8 caracteres) não é procurado', () => {
    const dist = files('curto', { 'main.js': 'const a="abc1234";' });
    const result = run('check-secrets.mjs', { DIST: dist, RESEND_API_KEY: 'abc1234' });
    expect(result.status, result.output).toBe(0);
  });

  test('aceita os "re_" que o próprio Angular tem no meio de nomes', () => {
    const dist = files('dist', {
      'main.js':
        'a.__ignore_ng_zone__=!0;mark_feature_usage("x");var store_value_for_a_long_time=1;',
    });
    const result = run('check-secrets.mjs', { DIST: dist });
    expect(result.status, result.output).toBe(0);
  });
});

test.describe('check-csp', () => {
  const page = (head: string) => `<!doctype html><html><head>${head}</head><body></body></html>`;
  const vercel = (hashes: string[]) =>
    JSON.stringify({
      headers: [
        {
          source: '/(.*)',
          headers: [
            {
              key: 'Content-Security-Policy',
              value: `default-src 'self'; script-src 'self' ${hashes.join(' ')}`.trim(),
            },
          ],
        },
      ],
    });
  const check = (dist: string) =>
    run('check-csp.mjs', { DIST: dist, VERCEL_CONFIG: join(dist, 'vercel.json') });

  test('passa no build com o vercel.json do projeto', () => {
    const result = run('check-csp.mjs');
    expect(result.status, result.output).toBe(0);
    expect(result.output).toContain('check-csp:');
  });

  test('reprova script inline sem hash, em qualquer página, e mostra o hash para colar no vercel.json', () => {
    const code = 'console.log("en")';
    const dist = files('dist', {
      'index.html': page(''),
      'en/index.html': page(`<script>${code}</script>`),
      'vercel.json': vercel([]),
    });
    const result = check(dist);
    expect(result.status).toBe(1);
    expect(result.output).toContain(join('en', 'index.html'));
    expect(result.output).toContain(sha256(code));
  });

  test('en/index.html vale para /en, sem barra no fim ("trailingSlash": false)', () => {
    const dist = files('dist', {
      'en/index.html': page(''),
      'vercel.json': JSON.stringify({
        headers: [
          {
            source: '/en',
            headers: [{ key: 'Content-Security-Policy', value: "default-src 'self'" }],
          },
        ],
      }),
    });
    const result = check(dist);
    expect(result.status, result.output).toBe(0);
  });

  test('reprova hash no vercel.json que nenhuma página usa', () => {
    const stale = sha256('script que já saiu do build');
    const dist = files('dist', { 'index.html': page(''), 'vercel.json': vercel([stale]) });
    const result = check(dist);
    expect(result.status).toBe(1);
    expect(result.output).toContain(stale);
  });

  test('reprova atributo de evento inline, que o CSP bloqueia', () => {
    const link = `<link rel="stylesheet" href="s.css" media="print" onload="this.media='all'">`;
    const dist = files('dist', { 'index.html': page(link), 'vercel.json': vercel([]) });
    const result = check(dist);
    expect(result.status).toBe(1);
    expect(result.output).toContain('onload');
  });

  test('aceita a página quando os hashes batem, e ignora scripts com src e blocos JSON', () => {
    const code = 'document.documentElement.dataset.ok = "1"';
    const head =
      `<script>${code}</script><script src="main.js" type="module"></script>` +
      '<script type="application/ld+json">{"@type":"Person"}</script><script id="ng-state" type="application/json">{}</script>';
    const dist = files('dist', { 'index.html': page(head), 'vercel.json': vercel([sha256(code)]) });
    const result = check(dist);
    expect(result.status, result.output).toBe(0);
  });
});

test('write-seo-files reprova index.html sem canonical', () => {
  const dist = files('dist', { 'index.html': '<!doctype html><title>x</title>' });
  const result = run('write-seo-files.mjs', { DIST: dist });
  expect(result.status).toBe(1);
  expect(result.output).toContain('write-seo-files:');
  expect(result.output).toContain('canonical');
});
