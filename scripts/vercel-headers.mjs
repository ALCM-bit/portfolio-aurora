// Cabeçalhos do vercel.json que valem para um caminho, como a Vercel aplica.
// Usado pelo servidor local dos testes (serve-dist.mjs) e pela checagem do CSP (check-csp.mjs).
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

/** Lê o vercel.json (VERCEL_CONFIG=vercel.json por padrão). */
export function loadVercelConfig(path = process.env.VERCEL_CONFIG ?? 'vercel.json') {
  return JSON.parse(readFileSync(resolve(path), 'utf8'));
}

/**
 * Converte o `source` de uma regra numa RegExp. A Vercel usa a sintaxe do path-to-regexp; aqui só
 * entram caminhos literais e grupos "(.*)", e qualquer outra coisa para o processo, para a emulação
 * não divergir da Vercel em silêncio.
 */
export function sourcePattern(source) {
  if (!/^\/[\w\-.~/]*(\(\.\*\)[\w\-.~/]*)*$/.test(source)) {
    throw new Error(
      `vercel.json: o source "${source}" usa sintaxe que scripts/vercel-headers.mjs não emula`,
    );
  }
  const literal = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`^${source.split('(.*)').map(literal).join('(.*)')}$`);
}

/** Cabeçalhos (nome em minúsculas → valor) das regras cujo `source` casa com o caminho; a última regra vence. */
export function headersFor(config, path) {
  const result = {};
  for (const rule of config.headers ?? []) {
    if (!sourcePattern(rule.source).test(path)) continue;
    for (const { key, value } of rule.headers) result[key.toLowerCase()] = value;
  }
  return result;
}
