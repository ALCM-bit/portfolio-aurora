// Confere, depois do build, se o CSP do vercel.json libera exatamente os scripts inline do HTML gerado
// (docs/adr/0005). O script de tema do index.html, o contrato de eventos do Angular e o script do CSS
// crítico são inline e entram no CSP por hash. Hash faltando: o navegador bloqueia o script em produção
// (sem o do CSS crítico, a folha de estilos fica em media="print"). Hash sobrando: o CSP libera um script
// que não existe mais. Atributos de evento inline (onload=…) o CSP bloqueia sempre.
// Uso: node scripts/check-csp.mjs   (DIST=dist/portfolio/browser e VERCEL_CONFIG=vercel.json por padrão)
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';
import { headersFor, loadVercelConfig } from './vercel-headers.mjs';

const root = resolve(process.env.DIST ?? 'dist/portfolio/browser');
const config = loadVercelConfig();

/** Blocos de dados (JSON-LD, estado da hidratação): o navegador não executa, e o CSP não se aplica. */
const DATA_TYPE = /(^|[/+])json$/i;

const sha256 = (code) => `'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`;

async function* htmlFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(path);
    else if (entry.isFile() && entry.name.endsWith('.html')) yield path;
  }
}

/**
 * Caminho em que a Vercel serve o arquivo: index.html → /, en/index.html → /en
 * (sem barra no fim: o vercel.json tem "trailingSlash": false).
 */
const urlPath = (file) =>
  '/' +
  relative(root, file)
    .split(sep)
    .join('/')
    .replace(/(^|\/)index\.html$/, '');

/** Fontes que valem para <script>: script-src-elem, senão script-src, senão default-src. */
function scriptSources(csp) {
  const directives = new Map(
    csp
      .split(';')
      .map((part) => part.trim().split(/\s+/))
      .filter(([name]) => name)
      .map(([name, ...sources]) => [name.toLowerCase(), sources]),
  );
  return (
    directives.get('script-src-elem') ??
    directives.get('script-src') ??
    directives.get('default-src') ??
    []
  );
}

const problems = [];
const allowed = new Set();
const used = new Set();
let pages = 0;
let inline = 0;

for await (const file of htmlFiles(root)) {
  pages++;
  const name = relative(root, file);
  const html = await readFile(file, 'utf8');
  const csp = headersFor(config, urlPath(file))['content-security-policy'];
  if (!csp) {
    problems.push(`${name}: o vercel.json não manda Content-Security-Policy para ${urlPath(file)}`);
    continue;
  }
  const sources = scriptSources(csp);
  for (const source of sources) if (/^'sha(256|384|512)-/.test(source)) allowed.add(source);

  for (const [, attrs, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\s*>/gi)) {
    if (/\ssrc\s*=/i.test(` ${attrs}`)) continue;
    const type = /\btype\s*=\s*["']?([^"'\s>]+)/i.exec(attrs)?.[1] ?? '';
    if (DATA_TYPE.test(type)) continue;
    inline++;
    const hash = sha256(code);
    used.add(hash);
    if (!sources.includes(hash))
      problems.push(`${name}: script inline sem hash no CSP; acrescente ao script-src: ${hash}`);
  }

  const markup = html.replace(/<(script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi, '');
  for (const [tag] of markup.matchAll(/<[a-z][^>]*>/gi)) {
    const handler = /\s(on[a-z]{3,})\s*=/i.exec(tag)?.[1];
    if (handler)
      problems.push(
        `${name}: atributo ${handler} inline, que o CSP bloqueia: ${tag.slice(0, 120)}`,
      );
  }
}

for (const hash of allowed) {
  if (!used.has(hash))
    problems.push(`vercel.json: nenhum script inline tem este hash; retire do script-src: ${hash}`);
}

if (pages === 0) {
  console.error(`check-csp: nenhum .html em ${root}; rode o ng build antes.`);
  process.exit(1);
}
if (problems.length) {
  console.error('check-csp: o CSP do vercel.json não bate com o HTML gerado:');
  for (const problem of problems) console.error(`  ${problem}`);
  process.exit(1);
}
console.log(
  `check-csp: ${inline} scripts inline em ${pages} página(s), todos liberados por hash no CSP do vercel.json`,
);
