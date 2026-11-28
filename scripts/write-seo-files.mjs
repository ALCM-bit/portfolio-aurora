// Escreve robots.txt e sitemap.xml no dist depois do prerender (roda no `npm run build`).
// O endereço vem do <link rel="canonical"> que o prerender gravou no index.html, para os três
// arquivos usarem sempre o mesmo endereço (docs/adr/0004).
// Uso: node scripts/write-seo-files.mjs   (DIST=dist/portfolio/browser por padrão)
import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';

const root = resolve(process.env.DIST ?? 'dist/portfolio/browser');
const html = await readFile(join(root, 'index.html'), 'utf8');
const canonical = /<link\b[^>]*\brel="canonical"[^>]*>/.exec(html)?.[0];
const home = canonical && /\bhref="([^"]+)"/.exec(canonical)?.[1];

if (!home || !/^https?:\/\/[^/]+\/$/.test(home)) {
  console.error(
    `write-seo-files: o index.html de ${root} não tem um <link rel="canonical"> com a raiz do site (veio ${home ?? 'nada'}).`,
  );
  process.exit(1);
}

await writeFile(
  join(root, 'robots.txt'),
  `User-agent: *\nAllow: /\n\nSitemap: ${home}sitemap.xml\n`,
);
await writeFile(
  join(root, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${home}</loc></url>\n</urlset>\n`,
);
console.log(`write-seo-files: robots.txt e sitemap.xml com ${home}`);
