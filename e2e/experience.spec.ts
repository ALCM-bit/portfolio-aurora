import { test, expect } from './fixtures';

test('o acordeão da experiência abre e fecha pelo teclado, e o painel fechado some', async ({
  page,
}) => {
  await page.goto('/');
  const pgfn = page.getByRole('button', { name: /PGFN/ });
  const highlight = page.getByText('Distribuição automática');
  await expect(pgfn).toHaveAttribute('aria-expanded', 'false');
  await expect(highlight).toBeHidden();

  await pgfn.focus();
  await page.keyboard.press('Enter');
  await expect(pgfn).toHaveAttribute('aria-expanded', 'true');
  await expect(highlight).toBeVisible();

  await page.keyboard.press('Space');
  await expect(pgfn).toHaveAttribute('aria-expanded', 'false');
  await expect(highlight).toBeHidden();
});
