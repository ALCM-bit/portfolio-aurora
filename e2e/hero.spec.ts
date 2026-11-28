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
