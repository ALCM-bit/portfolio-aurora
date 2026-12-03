// `ng build` com a única variável pública do bundle (CLAUDE.md, SPEC §10): a chave de site do Turnstile.
// Ela entra pelo --define como a constante NG_APP_TURNSTILE_SITE_KEY (src/app/core/turnstile-site-key.ts).
// Sem a variável, vale a chave de teste do Cloudflare, que sempre passa; em produção, a falta dela reprova o build.
// Uso: node scripts/ng-build.mjs   (o npm run build chama este script)
import { spawnSync } from 'node:child_process';

const TEST_SITE_KEY = '1x00000000000000000000AA';
const fromEnv = process.env.NG_APP_TURNSTILE_SITE_KEY?.trim();

if (!fromEnv && process.env.VERCEL_ENV === 'production') {
  console.error(
    'ng-build: NG_APP_TURNSTILE_SITE_KEY não está definida no ambiente de produção da Vercel.',
  );
  process.exit(1);
}
const siteKey = fromEnv || TEST_SITE_KEY;
if (!/^[0-9A-Za-z_-]{10,100}$/.test(siteKey)) {
  console.error(
    'ng-build: NG_APP_TURNSTILE_SITE_KEY não tem o formato de uma chave de site do Turnstile.',
  );
  process.exit(1);
}
console.log(`ng-build: chave de site do Turnstile ${fromEnv ? 'do ambiente' : 'de teste'}`);

const result = spawnSync(
  'npx',
  ['ng', 'build', '--define', `NG_APP_TURNSTILE_SITE_KEY=${JSON.stringify(siteKey)}`],
  {
    stdio: 'inherit',
    shell: process.platform === 'win32',
  },
);
process.exit(result.status ?? 1);
