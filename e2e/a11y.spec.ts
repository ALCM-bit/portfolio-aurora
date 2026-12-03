import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';

/**
 * WCAG 2.1 AA pelo axe (SPEC §12), nos dois temas. O axe olha a página inteira, então o teste
 * rola até o fim antes: o reveal (opacidade 0 até entrar na tela) e a frase do Sobre (palavras
 * apagadas até a rolagem chegar nelas) são efeitos de passagem, e o que se mede é o estado de leitura.
 */

async function revealAll(page: Page): Promise<void> {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = page.viewportSize()!.height / 2;
  for (let y = 0; y <= height; y += step) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await page.waitForTimeout(60);
  }
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.waitForTimeout(100);
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
        .map((a) => a.finished),
    ),
  );
}

for (const [path, scheme] of [
  ['/', 'dark'],
  ['/', 'light'],
  ['/en', 'dark'],
  ['/en', 'light'],
] as const) {
  test(`o axe não acha violação de WCAG 2.1 AA em ${path} (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto(path);
    await revealAll(page);

    const { violations } = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    const summary = violations.map(
      (v) =>
        `${v.id} (${v.impact}): ${v.nodes
          .slice(0, 6)
          .map((node) => node.target.join(' '))
          .join(' | ')}`,
    );
    expect(summary).toEqual([]);
  });
}
