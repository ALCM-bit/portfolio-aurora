import { siteUrl } from '../content/site';

/** Variáveis de ambiente do build. O prerender roda em Node; o navegador não lê nenhuma delas. */
export type BuildEnv = Readonly<Record<string, string | undefined>>;

/**
 * Endereço público do site (origem, sem barra no fim), usado no canonical, no Open Graph,
 * no JSON-LD e no robots.txt/sitemap.xml. Ordem (docs/adr/0004):
 * 1. `SITE_URL`, se alguém definir à mão (por exemplo, para fixar o www);
 * 2. `VERCEL_PROJECT_PRODUCTION_URL`, que a Vercel preenche no build com o domínio de produção
 *    do projeto (o domínio próprio quando existir, senão o .vercel.app), inclusive nos previews;
 * 3. fora da Vercel, o endereço provisório de content/site.ts.
 */
export function resolveSiteUrl(env: BuildEnv): string {
  const explicit = env['SITE_URL']?.trim();
  if (explicit) return httpOrigin(explicit, 'SITE_URL');
  const vercel = env['VERCEL_PROJECT_PRODUCTION_URL']?.trim();
  if (vercel) return httpOrigin(`https://${vercel}`, 'VERCEL_PROJECT_PRODUCTION_URL');
  return siteUrl;
}

/** process.env no prerender; objeto vazio onde não existe process. */
export function buildEnv(): BuildEnv {
  return (globalThis as { process?: { env?: BuildEnv } }).process?.env ?? {};
}

function httpOrigin(value: string, variable: string): string {
  let url: URL | undefined;
  try {
    url = new URL(value);
  } catch {
    url = undefined;
  }
  if (!url || (url.protocol !== 'https:' && url.protocol !== 'http:')) {
    throw new Error(
      `${variable} precisa ser um endereço http(s) completo, como https://example.com; veio "${value}".`,
    );
  }
  return url.origin;
}
