import type { Page } from '@playwright/test';
import { test, expect } from './fixtures';

const DARK_BG = 'rgb(23, 10, 24)';
const LIGHT_BG = 'rgb(251, 218, 247)';

const TOGGLE = 'Alternar entre tema claro e escuro';

const background = (page: Page) =>
  page.evaluate(() => getComputedStyle(document.body).backgroundColor);
const themeColors = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('meta[name="theme-color"]')].map((m) =>
      m.getAttribute('content'),
    ),
  );

test('sem escolha salva, segue o tema escuro do sistema', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  expect(await background(page)).toBe(DARK_BG);
});

test('sem escolha salva, segue o tema claro do sistema', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  expect(await background(page)).toBe(LIGHT_BG);
});

test('aplica o tema salvo antes do DOMContentLoaded', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.addInitScript(() => {
    localStorage.setItem('aurora-theme', 'light');
    document.addEventListener('DOMContentLoaded', () => {
      (window as unknown as { themeAtDcl: string | null }).themeAtDcl =
        document.documentElement.getAttribute('data-theme');
    });
  });
  await page.goto('/');
  expect(await page.evaluate(() => (window as unknown as { themeAtDcl: string }).themeAtDcl)).toBe(
    'light',
  );
  expect(await background(page)).toBe(LIGHT_BG);
  expect(await themeColors(page)).toEqual(['#FBDAF7', '#FBDAF7']);
});

test('com localStorage bloqueado, carrega sem erro e segue o sistema', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
  });
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  expect(await background(page)).toBe(LIGHT_BG);
});

test('o botão alterna o tema e a escolha persiste no reload', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await page.getByRole('button', { name: TOGGLE }).click();
  expect(await background(page)).toBe(LIGHT_BG);
  expect(await themeColors(page)).toEqual(['#FBDAF7', '#FBDAF7']);

  await page.reload();
  expect(await background(page)).toBe(LIGHT_BG);
  await page.getByRole('button', { name: TOGGLE }).click();
  expect(await background(page)).toBe(DARK_BG);
  expect(await themeColors(page)).toEqual(['#170A18', '#170A18']);
});

test('com localStorage bloqueado, o botão alterna sem erro', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      get() {
        throw new DOMException('blocked', 'SecurityError');
      },
    });
  });
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await page.getByRole('button', { name: TOGGLE }).click();
  expect(await background(page)).toBe(LIGHT_BG);
});

test('o tema claro escolhido em / continua em /en, e de volta', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  await page.getByRole('button', { name: TOGGLE }).click();
  expect(await background(page)).toBe(LIGHT_BG);
  await page.getByRole('link', { name: 'EN, View in English' }).click();
  await expect(page).toHaveURL(/\/en$/);
  expect(await background(page)).toBe(LIGHT_BG);
  await page.getByRole('link', { name: 'PT, Ver em português' }).click();
  await expect(page).toHaveURL(/\/$/);
  expect(await background(page)).toBe(LIGHT_BG);
});
