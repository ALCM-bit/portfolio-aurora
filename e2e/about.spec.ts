import { test, expect } from './fixtures';

/** Rola sem animação até o topo da frase ficar a `fraction` da altura da janela. */
const placeStatement = (fraction: number) => {
  const el = document.querySelector('#sobre .say')!;
  scrollTo({
    top: el.getBoundingClientRect().top + scrollY - innerHeight * fraction,
    behavior: 'instant',
  });
};

test('as palavras do Sobre acendem com a rolagem e o relógio mostra a hora de São Paulo', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-01-01T12:05:00Z'));
  await page.goto('/');
  const say = page.locator('#sobre .say');
  const lit = say.locator('.wd.lit');
  await expect(say).toHaveClass(/\bdim\b/);
  await expect(lit).toHaveCount(0);

  await page.evaluate(placeStatement, 0.6);
  await expect.poll(() => lit.count()).toBeGreaterThan(0);
  expect(await lit.count()).toBeLessThan(27);

  await page.evaluate(placeStatement, 0);
  await expect(lit).toHaveCount(27);

  await expect(page.locator('#sobre .clock')).toHaveText('09:05');
});
