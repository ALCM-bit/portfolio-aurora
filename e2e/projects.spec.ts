import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

/** Rola até o 2º cartão cobrir metade do 1º (o 1º preso a 84 px do topo). */
async function stackHalfway(page: Page) {
  await page.evaluate(() => {
    const [first, second] = document.querySelectorAll<HTMLElement>('.deck > .pj');
    const top = second.getBoundingClientRect().top + scrollY;
    scrollTo({ top: top - 84 - first.offsetHeight / 2, behavior: 'instant' });
  });
}
const firstCard = (page: Page) => page.locator('.deck > .pj').first();
const look = (page: Page) =>
  firstCard(page)
    .locator('.pj-in')
    .evaluate((el) => {
      const style = getComputedStyle(el);
      return { transform: style.transform, filter: style.filter };
    });

test('em tela larga e alta, o cartão de trás encolhe e escurece; ao estreitar a janela, volta ao normal', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(firstCard(page)).toHaveCSS('position', 'sticky');
  await stackHalfway(page);
  await expect
    .poll(async () => (await look(page)).transform)
    .toMatch(/^matrix\(0\.9[4-9]\d*, 0, 0, 0\.9[4-9]\d*, 0, 0\)$/);
  expect((await look(page)).filter).toMatch(/^brightness\(0\.[5-9]\d*\)$/);

  await page.setViewportSize({ width: 800, height: 800 });
  await expect(firstCard(page)).toHaveCSS('position', 'static');
  await expect.poll(() => look(page)).toEqual({ transform: 'none', filter: 'none' });
});

test('em tela baixa (menos de 740 px), os cartões não grudam nem encolhem', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 700 });
  await page.goto('/');
  await expect(firstCard(page)).toHaveCSS('position', 'static');
  await stackHalfway(page);
  await page.waitForTimeout(200);
  expect(await look(page)).toEqual({ transform: 'none', filter: 'none' });
});

test('com reduced motion, o deck gruda mas não encolhe, e o traço que corre no caminho some', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await expect(firstCard(page)).toHaveCSS('position', 'sticky');
  await stackHalfway(page);
  await page.waitForTimeout(200);
  expect(await look(page)).toEqual({ transform: 'none', filter: 'none' });
  await expect(page.locator('.pipe .p-run')).toHaveCSS('display', 'none');
  await expect(page.locator('.pipe .p-base')).toBeVisible();
});
