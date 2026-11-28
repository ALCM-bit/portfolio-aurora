import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

/** Cor de um token resolvida pelo navegador (rgb). */
const tokenColor = (page: Page, token: string) =>
  page.evaluate((name) => {
    const probe = document.createElement('i');
    probe.style.color = `var(${name})`;
    document.body.append(probe);
    const color = getComputedStyle(probe).color;
    probe.remove();
    return color;
  }, token);
const barColors = (page: Page) =>
  page
    .locator('#stack .stack > .card')
    .evaluateAll((cards) =>
      cards.map(
        (card) => getComputedStyle(card.querySelector('.lvl li')!, '::before').backgroundColor,
      ),
    );

for (const scheme of ['dark', 'light'] as const) {
  test(`tema ${scheme === 'dark' ? 'escuro' : 'claro'}: Back-end e Arquitetura usam --lvl, Front-end usa --lvl2`, async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto('/');
    const [lvl, lvl2] = [await tokenColor(page, '--lvl'), await tokenColor(page, '--lvl2')];
    expect(lvl).not.toBe(lvl2);
    expect(await barColors(page)).toEqual([lvl, lvl, lvl2]);
  });
}

test('as barras começam vazias abaixo da dobra e crescem até a largura do nível quando a coluna aparece', async ({
  page,
}) => {
  await page.goto('/');
  const firstBar = page.locator('#stack .lvl li').first();
  const grow = () => firstBar.evaluate((li) => getComputedStyle(li, '::before').transform);
  expect(await grow()).toBe('matrix(0, 0, 0, 1, 0, 0)');
  await page.locator('#stack .stack').scrollIntoViewIfNeeded();
  await expect.poll(grow, { timeout: 4000 }).toBe('none');
  const widths = await page
    .locator('#stack .stack > .card')
    .first()
    .locator('.lvl li')
    .evaluateAll((items) =>
      items.map((li) =>
        Math.round(
          (parseFloat(getComputedStyle(li, '::before').width) / li.getBoundingClientRect().width) *
            100,
        ),
      ),
    );
  expect(widths).toEqual([100, 100, 67, 67, 34]);
});
