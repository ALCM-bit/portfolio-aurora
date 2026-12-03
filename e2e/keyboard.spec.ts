import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * Teclado (SPEC §12: experiência, diagramas e botões operáveis só com teclado; foco visível).
 * O foco é um contorno de 2 px na cor --accent2 do tema (CLAUDE.md); nos campos do formulário,
 * como no modelo aprovado da fase 1.3, é a borda em --accent2 (mais um anel suave).
 */

const TOGGLE = 'Alternar entre tema claro e escuro';

/** --accent2 do tema atual, no formato rgb() do getComputedStyle. */
const accent2 = (page: Page) =>
  page.evaluate(() => {
    const probe = document.createElement('i');
    probe.style.color = 'var(--accent2)';
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  });

/** As paradas do Tab, na ordem da página. */
function tabStops(page: Page): Locator[] {
  const nav = page.getByRole('navigation');
  const projectLinks = page.locator('#projetos').getByRole('link');
  const contact = page.locator('#contato');
  return [
    nav.getByRole('link', { name: 'FM, Início' }),
    ...['Sobre', 'Experiência', 'Projetos', 'Stack', 'Contato'].map((name) =>
      nav.getByRole('link', { name, exact: true }),
    ),
    nav.getByRole('link', { name: 'EN, View in English' }),
    nav.getByRole('button', { name: TOGGLE }),
    page.getByRole('link', { name: /ir para a seção Sobre$/ }),
    page.locator('#experiencia').getByRole('button', { name: /MXM Sistemas/ }),
    page.locator('#experiencia').getByRole('button', { name: /PGFN/ }),
    ...[0, 1, 2, 3, 4, 5].map((i) => projectLinks.nth(i)),
    ...['Nome', 'E-mail', 'Empresa (opcional)', 'Mensagem'].map((name) =>
      contact.getByRole('textbox', { name, exact: true }),
    ),
    contact.getByRole('button', { name: 'Enviar mensagem' }),
    contact.getByRole('button', { name: 'copiar e-mail' }),
    contact.getByRole('link', { name: 'LinkedIn' }),
    contact.getByRole('link', { name: 'GitHub' }),
    contact.getByRole('link', { name: 'Currículo (PDF)' }),
    contact.getByRole('link', { name: /^voltar ao topo/ }),
  ];
}

for (const scheme of ['dark', 'light'] as const) {
  test(`o Tab passa por menu, tema, empresas, projetos e contato, com o foco visível (${scheme})`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    await expect(page.locator('#projetos').getByRole('link')).toHaveText([
      'API',
      'Lambda',
      'Infra',
      'Vídeo',
      'Repositório',
      'Repositório',
    ]);
    const color = await accent2(page);

    for (const [i, stop] of tabStops(page).entries()) {
      await page.keyboard.press('Tab');
      await expect(stop, `parada ${i + 1}`).toBeFocused();
      if (await stop.evaluate((el) => el.matches('input, textarea'))) {
        await expect(stop, `borda do campo ${i + 1}`).toHaveCSS('border-top-color', color);
        continue;
      }
      await expect(stop, `contorno da parada ${i + 1}`).toHaveCSS('outline-style', 'solid');
      await expect(stop, `contorno da parada ${i + 1}`).toHaveCSS('outline-width', '2px');
      await expect(stop, `contorno da parada ${i + 1}`).toHaveCSS('outline-color', color);
    }
    // depois do "voltar ao topo", o foco sai da página: não há armadilha nem parada escondida
    await page.keyboard.press('Tab');
    await expect
      .poll(() => page.evaluate(() => document.activeElement === document.body))
      .toBe(true);
  });
}

test('Enter e Espaço abrem e fecham a empresa alcançada pelo Tab', async ({ page }) => {
  await page.goto('/');
  const pgfn = page.locator('#experiencia').getByRole('button', { name: /PGFN/ });
  const panel = page.locator(`#${await pgfn.getAttribute('aria-controls')}`);
  for (let i = 0; i < 20 && !(await pgfn.evaluate((el) => el === document.activeElement)); i++) {
    await page.keyboard.press('Tab');
  }
  await expect(pgfn).toBeFocused();
  await expect(pgfn).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toBeHidden();

  await page.keyboard.press('Enter');
  await expect(pgfn).toHaveAttribute('aria-expanded', 'true');
  await expect(panel).toBeVisible();

  await page.keyboard.press('Space');
  await expect(pgfn).toHaveAttribute('aria-expanded', 'false');
  await expect(panel).toBeHidden();
});

test('os três diagramas são imagens com descrição, sem nada focável dentro', async ({ page }) => {
  await page.goto('/');
  const diagrams = page.locator('#projetos').getByRole('img');
  await expect(diagrams).toHaveCount(3);
  for (const diagram of await diagrams.all()) {
    await expect(diagram).toHaveAttribute('aria-label', /\S.{30,}/);
    await expect(diagram.locator('a, button, [tabindex]')).toHaveCount(0);
  }
});
