// Servidor estático mínimo para o HTML do prerender (dist/portfolio/browser).
// Usado pelos testes e2e, pelo Lighthouse e pela comparação com o protótipo; não vai para produção.
// Escuta só em 127.0.0.1: outra máquina da rede não alcança o servidor.
// Faz o que a Vercel faz e o dist não tem: aplica os cabeçalhos do vercel.json (inclusive o CSP),
// tira a barra do fim do caminho com 308 quando o vercel.json tem "trailingSlash": false (/en/ → /en),
// comprime o que é texto (brotli, senão gzip, conforme o Accept-Encoding; o Lighthouse mede o tamanho
// transferido) e responde o script do Web Analytics, que lá vem da plataforma (aqui, um arquivo vazio).
// Uso: node scripts/serve-dist.mjs   (PORT=4300, DIST=dist/portfolio/browser e VERCEL_CONFIG=vercel.json por padrão)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { headersFor, loadVercelConfig } from './vercel-headers.mjs';

const root = resolve(process.env.DIST ?? 'dist/portfolio/browser');
const port = Number(process.env.PORT ?? 4300);
const HOST = '127.0.0.1';
const vercel = loadVercelConfig();
const ANALYTICS_SCRIPT = '/_vercel/insights/script.js';
/** Caminho com barra no fim, menos "/": a mesma regra que a Vercel gera para "trailingSlash": false. */
const TRAILING_SLASH = /^\/((?:[^/]+\/)*[^/]+)\/$/;

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.pdf': 'application/pdf',
  '.webmanifest': 'application/manifest+json',
};

const COMPRESSIBLE = /^(text\/|application\/(json|xml|manifest\+json)|image\/svg\+xml)/;

/** Corpo comprimido como a Vercel entregaria. Brotli no nível 5, o de compressão na hora: não melhora a medição. */
function encode(acceptEncoding, type, body) {
  if (!COMPRESSIBLE.test(type)) return { body };
  if (/\bbr\b/.test(acceptEncoding)) {
    return {
      encoding: 'br',
      body: brotliCompressSync(body, { params: { [constants.BROTLI_PARAM_QUALITY]: 5 } }),
    };
  }
  if (/\bgzip\b/.test(acceptEncoding)) return { encoding: 'gzip', body: gzipSync(body) };
  return { body };
}

/** O caminho do pedido decodificado, ou null se o %-encoding for inválido (o decodeURIComponent lança). */
function decodePath(urlPath) {
  try {
    return decodeURIComponent(urlPath);
  } catch {
    return null;
  }
}

/** O arquivo do dist para um caminho já decodificado; null se não existir ou se sair da pasta. */
async function resolveFile(path) {
  const file = normalize(join(root, path));
  if (file !== root && !file.startsWith(root + sep)) return null;
  try {
    const info = await stat(file);
    if (info.isDirectory()) return resolveFile(join(path, 'index.html'));
    return file;
  } catch {
    return null;
  }
}

createServer(async (req, res) => {
  const url = req.url ?? '/';
  const path = url.split('?')[0];
  const send = (status, type, body) => {
    const encoded = encode(req.headers['accept-encoding'] ?? '', type, body);
    res.writeHead(status, {
      ...headersFor(vercel, path),
      'content-type': type,
      'cache-control': 'no-store',
      ...(COMPRESSIBLE.test(type) && { vary: 'accept-encoding' }),
      ...(encoded.encoding && { 'content-encoding': encoded.encoding }),
    });
    res.end(req.method === 'HEAD' ? undefined : encoded.body);
  };
  if (vercel.trailingSlash === false && TRAILING_SLASH.test(path)) {
    const location = path.slice(0, -1) + url.slice(path.length); // mantém a query string
    res.writeHead(308, { ...headersFor(vercel, path), location, 'cache-control': 'no-store' });
    return res.end();
  }
  if (path === ANALYTICS_SCRIPT) return send(200, types['.js'], '');
  const decoded = decodePath(path);
  if (decoded === null) return send(400, types['.txt'], '400');
  const file = await resolveFile(decoded);
  if (!file) return send(404, types['.txt'], '404');
  send(200, types[extname(file)] ?? 'application/octet-stream', await readFile(file));
}).listen(port, HOST, () => {
  console.log(`dist em http://localhost:${port} (${root})`);
});
