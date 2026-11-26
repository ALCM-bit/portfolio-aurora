import { test, expect } from './fixtures';

test.use({ javaScriptEnabled: false });

test('sem JavaScript, o HTML do prerender mostra tudo', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page).toHaveTitle('Felipe Magalhães · Back-end e Arquitetura de Software');

  const nav = page.getByRole('navigation', { name: 'Seções' });
  await expect(nav).toBeVisible();
  await expect(nav.getByRole('link')).toHaveText(['FM', 'Sobre', 'Experiência', 'Projetos', 'Stack', 'Contato']);

  await expect(page.getByRole('heading', { level: 1, name: 'Felipe Magalhães' })).toBeVisible();
  await expect(page.locator('.hero .kicker')).toHaveText('Aberto a conversas · São Paulo');
  await expect(page.locator('.hero .rot-in span')).toHaveCount(5);
  await expect(page.locator('.hero .facts dd')).toHaveText(['MXM Sistemas', 'Arquitetura de Software · FIAP', '.NET · DDD · AWS']);
  await expect(page.getByRole('link', { name: 'Rolar para a seção Sobre' })).toBeVisible();

  const tracks = page.locator('.bands[aria-hidden="true"] .track');
  await expect(tracks).toHaveCount(2);
  await expect(tracks.first().locator('span')).toHaveCount(32);
  await expect(tracks.last().locator('span')).toHaveCount(32);

  const about = page.locator('#sobre');
  await expect(about.getByRole('heading', { level: 2, name: 'Sobre' })).toBeVisible();
  await expect(about.locator('.say')).toHaveText(
    'Fullstack no papel, back-end por escolha. Construo APIs em C# e .NET, modelo domínios com DDD e ajudo sistemas legados a virarem microsserviços sem parar a operação.',
  );
  await expect(about.locator('.say .wd')).toHaveCount(27);
  await expect(about.locator('.num')).toHaveText(['~6/semana', '8–40h', '50–100']);
  await expect(about.locator('.clock')).toHaveText('--:--');
  await expect(about.locator('.edu li')).toHaveCount(3);
  await expect(about.locator('.how li')).toHaveCount(4);

  const xp = page.locator('#experiencia');
  await expect(xp.getByRole('heading', { level: 2, name: 'Onde eu trabalhei' })).toBeVisible();
  await expect(xp.locator('.co')).toHaveText(['MXM Sistemas', 'PGFN']);
  await expect(xp.getByRole('button', { name: /MXM Sistemas/ })).toHaveAttribute('aria-expanded', 'true');
  await expect(xp.getByText('Modernização de legado')).toBeVisible();

  // Animações CSS de entrada (finitas) terminam sozinhas; espera por elas antes de medir.
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getComputedTiming().endTime !== Infinity)
        .map((a) => a.finished),
    ),
  );
  const invisible = await page.evaluate(() =>
    [...document.querySelectorAll('main *')]
      .filter((el) => !el.closest('[aria-hidden="true"]'))
      .filter((el) => getComputedStyle(el).opacity === '0')
      .map((el) => el.outerHTML.slice(0, 120)),
  );
  expect(invisible).toEqual([]);
});
