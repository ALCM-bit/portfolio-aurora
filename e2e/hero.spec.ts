import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

const TOGGLE = 'Alternar entre tema claro e escuro';

/** Cor do pixel do canto superior esquerdo do canvas da aurora. */
const corner = (page: Page) =>
  page
    .locator('.hero canvas')
    .evaluate((canvas: HTMLCanvasElement) => [
      ...canvas.getContext('2d')!.getImageData(0, 0, 1, 1).data,
    ]);

test('a aurora pinta o canvas e redesenha com a outra paleta ao trocar o tema', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'dark', reducedMotion: 'reduce' });
  await page.goto('/');
  await expect.poll(() => corner(page)).not.toEqual([0, 0, 0, 0]);
  const dark = await corner(page);

  await page.getByRole('button', { name: TOGGLE }).click();
  await expect.poll(() => corner(page)).not.toEqual(dark);
});

test('o selo desenha todas as letras no círculo, sem cortar o fim', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);

  // O textPath não desenha as letras que passam do fim do caminho: elas ficam com extensão zero.
  // A largura das letras varia com a tela (arredondamento por pixel), por isso não basta medir o texto.
  const blank = await page
    .locator('.hero .badge text')
    .evaluate((text: SVGTextElement) =>
      Array.from({ length: text.getNumberOfChars() }, (_, i) => i).filter(
        (i) => text.getExtentOfChar(i).width === 0,
      ),
    );
  expect(blank).toEqual([]);
});
