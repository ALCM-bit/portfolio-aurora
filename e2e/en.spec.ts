import { test as base, type Page } from '@playwright/test';
import { test, expect } from './fixtures';
import {
  aboutEyebrow,
  contact,
  experienceSection,
  navLabels,
  profile,
  projectsSection,
  seo,
  stackSection,
  type RichSegment,
} from '../src/app/content';

/**
 * Versão em inglês em `/en` (fase 2): uma segunda página do prerender, com o mesmo `App`.
 * O idioma sai do caminho (token LANG); o navegador hidrata sem o Router.
 */

/** As sete seções do <main>, na ordem da página. */
const SECTIONS = ['.hero', '.bands', '#sobre', '#experiencia', '#projetos', '#stack', '#contato'];

/** Textos em português que não podem aparecer em `/en` (texto visível e nomes acessíveis). */
const SENTINELS = [
  'Experiência',
  'Trabalhos selecionados',
  'Currículo',
  'Alternar entre tema claro e escuro',
];

/** Título de seção em inglês, com espaço onde o título quebra a linha. */
const titleEn = (title: readonly RichSegment[]) =>
  title.map((part) => (part.lineBreakBefore ? ' ' : '') + part.text.en).join('');

/** Confere o texto em inglês das seções, com ou sem JavaScript. */
async function expectEnglish(page: Page): Promise<void> {
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await expect(page).toHaveTitle(seo.title.en);
  for (const selector of SECTIONS) await expect(page.locator(`main ${selector}`)).toHaveCount(1);

  await expect(page.getByRole('heading', { level: 1, name: profile.name })).toBeVisible();
  await expect(page.locator('.hero .pitch .lead')).toHaveText(profile.headline.en);

  const nav = page.getByRole('navigation', { name: navLabels.landmark.en });
  await expect(nav.getByRole('link')).toHaveText([
    'FM',
    'About',
    'Experience',
    'Projects',
    'Stack',
    'Contact',
    'PT',
  ]);
  await expect(nav.getByRole('button', { name: navLabels.themeToggle.en })).toBeVisible();

  await expect(page.locator('#sobre h2')).toHaveText(aboutEyebrow.en);
  for (const [id, title] of [
    ['experiencia', experienceSection.title],
    ['projetos', projectsSection.title],
    ['stack', stackSection.title],
    ['contato', contact.title],
  ] as const) {
    await expect(page.locator(`#${id} h2`)).toHaveText(titleEn(title), { useInnerText: true });
  }
}

/** Textos-sentinela em português que sobraram: texto visível e atributos lidos pelo leitor de tela. */
function portugueseLeftovers(page: Page): Promise<string[]> {
  return page.evaluate((sentinels) => {
    const texts = [document.body.innerText];
    for (const el of document.querySelectorAll('*')) {
      for (const attr of ['aria-label', 'title', 'alt']) {
        const value = el.getAttribute(attr);
        if (value) texts.push(value);
      }
    }
    return sentinels.filter((word) => texts.some((text) => text.includes(word)));
  }, SENTINELS);
}

test('/en responde 200 com a página em inglês e hidrata sem erros', async ({ page }) => {
  const response = await page.goto('/en');
  expect(response?.status()).toBe(200);
  await expectEnglish(page);

  // Hidratação: o clique no botão de tema funciona (os erros NG05xx a fixture reprova).
  const before = await page.locator('html').getAttribute('data-theme');
  await page.getByRole('button', { name: navLabels.themeToggle.en }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', before ?? '');
});

test('/en não mostra os textos-sentinela em português', async ({ page }) => {
  await page.goto('/en');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  expect(await portugueseLeftovers(page)).toEqual([]);
});

for (const url of ['/en?utm_source=x', '/en#contato']) {
  test(`${url} carrega em inglês, sem erro de console`, async ({ page }) => {
    await page.goto(url);
    await expectEnglish(page);
    await page.getByRole('button', { name: navLabels.themeToggle.en }).click();
    expect(await portugueseLeftovers(page)).toEqual([]);
  });
}

test('/ continua em português', async ({ page }) => {
  const response = await page.goto('/');
  expect(response?.status()).toBe(200);
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page).toHaveTitle(seo.title.pt);
  await expect(
    page.getByRole('navigation', { name: navLabels.landmark.pt }).getByRole('link'),
  ).toHaveText(['FM', 'Sobre', 'Experiência', 'Projetos', 'Stack', 'Contato', 'EN']);
});

base('/en/ responde 308 para /en, e / não redireciona', async ({ request }) => {
  const slash = await request.get('/en/', { maxRedirects: 0 });
  expect(slash.status()).toBe(308);
  expect(slash.headers()['location']).toBe('/en');

  const query = await request.get('/en/?utm_source=x', { maxRedirects: 0 });
  expect(query.status()).toBe(308);
  expect(query.headers()['location']).toBe('/en?utm_source=x');

  expect((await request.get('/', { maxRedirects: 0 })).status()).toBe(200);
  expect((await request.get('/en', { maxRedirects: 0 })).status()).toBe(200);
});

test.describe('sem JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('o HTML do prerender de /en mostra as seções em inglês', async ({ page }) => {
    await page.goto('/en');
    await expectEnglish(page);
    expect(await portugueseLeftovers(page)).toEqual([]);
  });
});

test.describe('links internos ficam na página do idioma', () => {
  const PAGES = [
    { path: '/', lang: 'pt' },
    { path: '/en', lang: 'en' },
  ] as const;

  /** Clica no link e confere: mesma página (sem recarregar), fragmento certo e seção na tela. */
  async function clicaEConfere(
    page: Page,
    link: ReturnType<Page['locator']>,
    path: string,
    id: string,
  ) {
    await page.evaluate(() => ((window as unknown as { marca: number }).marca = 1));
    await link.click();
    await expect.poll(() => new URL(page.url()).hash).toBe(`#${id}`);
    expect(new URL(page.url()).pathname).toBe(path);
    expect(await page.evaluate(() => (window as unknown as { marca?: number }).marca)).toBe(1);
    await expect
      .poll(() =>
        page.evaluate((target) => {
          const rect = document.getElementById(target)!.getBoundingClientRect();
          return rect.top < window.innerHeight && rect.bottom > 0;
        }, id),
      )
      .toBe(true);
  }

  for (const { path, lang } of PAGES) {
    test(`${path}: menu, logo, selo e voltar ao topo`, async ({ page }) => {
      await page.goto(path);
      const nav = page.getByRole('navigation', { name: navLabels.landmark[lang] });
      const items = nav.locator('a[href*="#"]');
      const hrefs = await items.evaluateAll((links) =>
        links.map((link) => link.getAttribute('href')),
      );
      const base = path === '/' ? '/' : path;
      expect(hrefs).toEqual(
        ['topo', 'sobre', 'experiencia', 'projetos', 'stack', 'contato'].map(
          (id) => `${base}#${id}`,
        ),
      );
      for (const id of ['sobre', 'experiencia', 'projetos', 'stack', 'contato']) {
        // o item "hideOnMobile" pode estar escondido em tela estreita; o viewport padrão é largo
        await clicaEConfere(page, nav.locator(`a[href$="#${id}"]`), path, id);
      }
      await clicaEConfere(page, page.locator('.foot a[href$="#topo"]'), path, 'topo');
      await clicaEConfere(page, nav.locator('a.logo'), path, 'topo');
      await clicaEConfere(page, page.locator('a.badge'), path, 'sobre');
    });

    for (const query of ['', path === '/' ? '?fbclid=x' : '?utm_source=x']) {
      test(`${path}${query}: o texto do selo acompanha o círculo`, async ({ page }) => {
        await page.goto(path + query);
        // Com o textPath quebrado, o texto vira uma linha reta cortada (cerca de 281 x 11).
        const box = await page.locator('a.badge text').evaluate((el) => {
          const { width, height } = (el as unknown as SVGGraphicsElement).getBBox();
          return { width, height };
        });
        expect(box.height).toBeGreaterThan(80);
        expect(Math.abs(box.width - box.height)).toBeLessThan(30);
      });
    }
  }
});
