import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * Com prefers-reduced-motion, a página aparece parada e completa (CLAUDE.md): nenhuma animação CSS ou
 * Web Animations, nada escondido esperando a revelação (.pre) nem palavras apagadas no Sobre (.dim),
 * e o laço de requestAnimationFrame desligado.
 */

/** Conta as chamadas de requestAnimationFrame desde o carregamento (window.rafCalls). */
async function countFrames(page: Page): Promise<() => Promise<number>> {
  await page.addInitScript(() => {
    const calls = { count: 0 };
    const original = window.requestAnimationFrame.bind(window);
    Object.assign(window, { rafCalls: calls });
    window.requestAnimationFrame = (callback) => {
      calls.count++;
      return original(callback);
    };
  });
  return () =>
    page.evaluate(() => (window as unknown as { rafCalls: { count: number } }).rafCalls.count);
}

/** Chamadas de requestAnimationFrame em 1 s de página parada. Um laço contínuo faz uma por quadro (~60). */
async function framesInOneSecond(page: Page, frames: () => Promise<number>): Promise<number> {
  const before = await frames();
  await page.waitForTimeout(1000);
  return (await frames()) - before;
}

/** Desce a página inteira, um viewport por vez, e volta ao topo. */
async function scrollThrough(page: Page): Promise<void> {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = page.viewportSize()!.height;
  for (let y = 0; y <= height; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(50);
  }
  await page.evaluate(() => window.scrollTo(0, 0));
}

const animations = (page: Page) =>
  page.evaluate(() =>
    document.getAnimations().map((a) => (a as CSSAnimation).animationName ?? a.id),
  );
const hidden = (page: Page) =>
  page.evaluate(() => [...document.querySelectorAll('.pre, .dim')].map((el) => el.className));

test('com reduced motion, nenhuma animação, nada escondido e nenhum laço de quadros', async ({
  page,
}) => {
  const frames = await countFrames(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');

  // expect.soft: cada regra quebrada aparece no relatório, não só a primeira.
  expect.soft(await animations(page), 'animações ao carregar').toEqual([]);
  expect.soft(await hidden(page), '.pre/.dim ao carregar').toEqual([]);

  await scrollThrough(page);
  expect.soft(await animations(page), 'animações depois de rolar').toEqual([]);
  expect.soft(await hidden(page), '.pre/.dim depois de rolar').toEqual([]);
  // A hidratação e a rolagem podem pedir um quadro ou outro; um laço pediria ~60 por segundo.
  expect
    .soft(await framesInOneSecond(page, frames), 'requestAnimationFrame em 1 s parado')
    .toBeLessThan(5);
});

test('com movimento, o laço de quadros roda no topo (controle do teste acima)', async ({
  page,
}) => {
  const frames = await countFrames(page);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/');
  await expect.poll(() => page.evaluate(() => document.getAnimations().length)).toBeGreaterThan(0);
  // ~60 por segundo numa máquina livre; com a suíte em paralelo o Chromium headless cai para ~20.
  // O limite fica no dobro do teto do teste acima (5): separa "laço rodando" de "nenhum laço".
  expect(await framesInOneSecond(page, frames)).toBeGreaterThan(10);
});
