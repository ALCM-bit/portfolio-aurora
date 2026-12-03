import type { APIResponse, Page } from '@playwright/test';
import { test, expect } from './fixtures';
import { profile, seo, shareImage } from '../src/app/content';
import { resolveSiteUrl } from '../src/app/core/site-url';

/** Build e testes rodam no mesmo ambiente: o endereço esperado sai das mesmas variáveis (docs/adr/0004). */
const origin = resolveSiteUrl(process.env);
const home = `${origin}/`;

/** Os três `hreflang` que as duas páginas e cada `<url>` do sitemap declaram. */
const alternates = [
  ['pt-BR', home],
  ['en', `${origin}/en`],
  ['x-default', home],
];

test.use({ javaScriptEnabled: false });

/** { 'og:title': '…', … } das metas cujo atributo `attr` começa por `prefix`. */
function metas(
  page: Page,
  attr: 'name' | 'property',
  prefix: string,
): Promise<Record<string, string>> {
  return page
    .locator(`meta[${attr}^="${prefix}"]`)
    .evaluateAll(
      (els, a) =>
        Object.fromEntries(els.map((el) => [el.getAttribute(a), el.getAttribute('content')])),
      attr,
    );
}

/** [largura, altura] de uma resposta PNG, lidas do cabeçalho IHDR. */
async function pngSize(response: APIResponse): Promise<[number, number]> {
  expect(response.status()).toBe(200);
  expect(response.headers()['content-type']).toBe('image/png');
  const png = await response.body();
  expect(png.subarray(0, 8).toString('hex')).toBe('89504e470d0a1a0a');
  return [png.readUInt32BE(16), png.readUInt32BE(20)];
}

test('o HTML do prerender traz título, descrição, canonical, Open Graph e Twitter Card', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page).toHaveTitle(seo.title.pt);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    seo.description.pt,
  );
  expect(seo.description.pt.length).toBeLessThanOrEqual(155);

  await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', home);
  const og = await metas(page, 'property', 'og:');
  expect(og).toMatchObject({
    'og:type': 'website',
    'og:url': home,
    'og:title': seo.title.pt,
    'og:description': seo.description.pt,
    'og:image': `${origin}${shareImage.path.pt}`,
    'og:image:width': '1200',
    'og:image:height': '630',
  });
  const twitter = await metas(page, 'name', 'twitter:');
  expect(twitter).toMatchObject({
    'twitter:card': 'summary_large_image',
    'twitter:image': og['og:image'],
  });
});

test('o JSON-LD Person do HTML é válido, com nome, cargo, sameAs e knowsAbout', async ({
  page,
}) => {
  await page.goto('/');
  const blocks = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(blocks).toHaveLength(1);
  const person = JSON.parse(blocks[0]);
  expect(person).toMatchObject({
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    url: home,
    jobTitle: 'Full Stack Developer Júnior',
    sameAs: [profile.links.linkedin, profile.links.github],
  });
  expect(person.knowsAbout).toEqual(
    expect.arrayContaining(['C#', '.NET', 'DDD', 'Microsserviços', 'AWS']),
  );
});

test('robots.txt libera o site e aponta o sitemap, que lista a página', async ({ request }) => {
  const robots = await request.get('/robots.txt');
  expect(robots.status()).toBe(200);
  expect(robots.headers()['content-type']).toContain('text/plain');
  expect((await robots.text()).split('\n')).toEqual(
    expect.arrayContaining(['User-agent: *', 'Allow: /', `Sitemap: ${origin}/sitemap.xml`]),
  );

  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.status()).toBe(200);
  expect(sitemap.headers()['content-type']).toContain('application/xml');
  const xml = await sitemap.text();
  expect(xml).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"');
  expect(xml).toContain('xmlns:xhtml="http://www.w3.org/1999/xhtml"');
  expect([...xml.matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1])).toEqual([
    home,
    `${origin}/en`,
  ]);
  const urls = xml.split('<url>').slice(1);
  expect(urls).toHaveLength(2);
  for (const url of urls) {
    expect(
      [...url.matchAll(/hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]),
    ).toEqual(alternates);
  }
});

test('a imagem de compartilhamento e os ícones existem, nos tamanhos certos', async ({
  page,
  request,
}) => {
  await page.goto('/');
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute(
    'href',
    '/favicon.svg',
  );
  await expect(page.locator('link[rel="icon"][sizes="32x32"]')).toHaveAttribute(
    'href',
    '/favicon.ico',
  );
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    'href',
    '/apple-touch-icon.png',
  );

  expect(await pngSize(await request.get(shareImage.path.pt))).toEqual([1200, 630]);
  expect(await pngSize(await request.get('/apple-touch-icon.png'))).toEqual([180, 180]);

  const svg = await request.get('/favicon.svg');
  expect(svg.headers()['content-type']).toBe('image/svg+xml');
  expect(await svg.text()).toMatch(
    /^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="0 0 64 64"/,
  );

  // ICO com uma imagem PNG de 32×32 (cabeçalho de 6 bytes + entrada de 16; 0 na largura/altura vale 256).
  const ico = await (await request.get('/favicon.ico')).body();
  expect([ico.readUInt16LE(0), ico.readUInt16LE(2), ico.readUInt16LE(4), ico[6], ico[7]]).toEqual([
    0, 1, 1, 32, 32,
  ]);
  expect(ico.subarray(ico.readUInt32LE(18), ico.readUInt32LE(18) + 8).toString('hex')).toBe(
    '89504e470d0a1a0a',
  );
});

test('sem JavaScript, o Web Analytics não está no HTML', async ({ page }) => {
  await page.goto('/');
  expect(await page.content()).not.toContain('_vercel/insights');
});

test('as duas páginas declaram idioma, canonical, og:url, og:locale e hreflang', async ({
  page,
}) => {
  for (const [path, lang, canonical, locale, other] of [
    ['/', 'pt-BR', home, 'pt_BR', 'en_US'],
    ['/en', 'en', `${origin}/en`, 'en_US', 'pt_BR'],
  ]) {
    await page.goto(path);
    await expect(page.locator('html')).toHaveAttribute('lang', lang);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', canonical);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical);
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute('content', locale);
    await expect(page.locator('meta[property="og:locale:alternate"]')).toHaveAttribute(
      'content',
      other,
    );
    expect(
      await page
        .locator('link[rel="alternate"][hreflang]')
        .evaluateAll((els) =>
          els.map((el) => [el.getAttribute('hreflang'), el.getAttribute('href')]),
        ),
    ).toEqual(alternates);
  }
});

test('/en traz título, descrição, imagem e JSON-LD em inglês', async ({ page, request }) => {
  await page.goto('/en');
  await expect(page).toHaveTitle(seo.title.en);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    seo.description.en,
  );
  const image = `${origin}${shareImage.path.en}`;
  expect(image.endsWith('/og-image-en.png')).toBe(true);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', image);
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', image);
  expect(await pngSize(await request.get(shareImage.path.en))).toEqual([1200, 630]);

  const person = JSON.parse(
    (await page.locator('script[type="application/ld+json"]').textContent()) as string,
  );
  expect(person).toMatchObject({ url: `${origin}/en`, jobTitle: 'Junior Full Stack Developer' });
});
