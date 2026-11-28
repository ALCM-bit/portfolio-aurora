import { siteUrl } from '../content/site';
import { buildEnv, resolveSiteUrl } from './site-url';

describe('resolveSiteUrl', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('usa SITE_URL quando definida, só a origem e sem barra no fim', () => {
    expect(resolveSiteUrl({ SITE_URL: 'https://site.test/' })).toBe('https://site.test');
    expect(resolveSiteUrl({ SITE_URL: ' https://www.site.test ' })).toBe('https://www.site.test');
  });

  it('sem SITE_URL, usa o domínio de produção que a Vercel informa no build', () => {
    expect(resolveSiteUrl({ VERCEL_PROJECT_PRODUCTION_URL: 'projeto.test' })).toBe(
      'https://projeto.test',
    );
    expect(
      resolveSiteUrl({
        SITE_URL: 'https://site.test',
        VERCEL_PROJECT_PRODUCTION_URL: 'projeto.test',
      }),
    ).toBe('https://site.test');
  });

  it('fora da Vercel e sem SITE_URL, fica o endereço provisório de content/site.ts', () => {
    expect(resolveSiteUrl({})).toBe(siteUrl);
    expect(resolveSiteUrl({ SITE_URL: '', VERCEL_PROJECT_PRODUCTION_URL: '  ' })).toBe(siteUrl);
  });

  it('SITE_URL que não é um endereço http(s) para o build com uma mensagem clara', () => {
    expect(() => resolveSiteUrl({ SITE_URL: 'site.test' })).toThrow(/SITE_URL/);
    expect(() => resolveSiteUrl({ SITE_URL: 'ftp://site.test' })).toThrow(/SITE_URL/);
  });

  it('buildEnv lê as variáveis do processo do build', () => {
    vi.stubEnv('SITE_URL', 'https://site.test');
    expect(resolveSiteUrl(buildEnv())).toBe('https://site.test');
  });
});
