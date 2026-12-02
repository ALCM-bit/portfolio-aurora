// Procura segredos no dist/ depois do build (CLAUDE.md: nenhum segredo no bundle do Angular).
// Reprova o formato de chave da Resend e os nomes das variáveis secretas da função (SPEC §10),
// que não têm motivo para chegar ao código do navegador. Quando essas variáveis existem no ambiente do
// build (na Vercel, existem), procura também o valor delas. Mostra o arquivo e a regra, nunca o valor.
// Uso: node scripts/check-secrets.mjs   (DIST=dist por padrão)
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';

const root = resolve(process.env.DIST ?? 'dist');

const rules = [
  // "re_" só no começo de um nome: o \b deixa passar o __ignore_ng_zone__ e o mark_feature_usage do Angular.
  { name: 'chave da Resend (re_…)', pattern: /\bre_[A-Za-z0-9_]{16,}/ },
  { name: 'TURNSTILE_SECRET', pattern: /TURNSTILE_SECRET/ },
  { name: 'RESEND_API_KEY', pattern: /RESEND_API_KEY/ },
  { name: 'UPSTASH_REDIS_REST_TOKEN', pattern: /UPSTASH_REDIS_REST_TOKEN/ },
];

/** Variáveis secretas da função (SPEC §10) cujo valor nunca pode aparecer no dist/. */
const SECRET_ENV = ['RESEND_API_KEY', 'TURNSTILE_SECRET_KEY', 'UPSTASH_REDIS_REST_TOKEN'];
/** Valores curtos dariam falso positivo; nenhuma chave real é tão curta. */
const MIN_SECRET_LENGTH = 8;
const values = SECRET_ENV.map((name) => ({ name, value: process.env[name]?.trim() ?? '' })).filter(
  ({ value }) => value.length >= MIN_SECRET_LENGTH,
);

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(path);
    else if (entry.isFile()) yield path;
  }
}

const findings = [];
let scanned = 0;
for await (const file of walk(root)) {
  const bytes = await readFile(file);
  if (bytes.subarray(0, 8192).includes(0)) continue; // binário: imagens e fontes
  scanned++;
  const text = bytes.toString('utf8');
  for (const rule of rules) {
    if (rule.pattern.test(text)) findings.push(`${relative(root, file)}: ${rule.name}`);
  }
  for (const { name, value } of values) {
    if (text.includes(value)) findings.push(`${relative(root, file)}: valor de ${name}`);
  }
}

if (scanned === 0) {
  console.error(`check-secrets: nenhum arquivo de texto em ${root}; rode o ng build antes.`);
  process.exit(1);
}
if (findings.length) {
  console.error(`check-secrets: segredo ou nome de variável secreta em ${root}:`);
  for (const finding of findings) console.error(`  ${finding}`);
  console.error(
    'Chaves ficam só nas variáveis de ambiente da Vercel, lidas pela função em api/ (SPEC §10).',
  );
  process.exit(1);
}
console.log(`check-secrets: nenhum segredo nos ${scanned} arquivos de texto de ${root}`);
