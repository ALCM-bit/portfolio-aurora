import { test, expect } from './fixtures';

test.use({ javaScriptEnabled: false });

test('sem JavaScript, o HTML do prerender mostra tudo', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR');
  await expect(page).toHaveTitle('Felipe Magalhães · Back-end e Arquitetura de Software');

  const nav = page.getByRole('navigation', { name: 'Seções' });
  await expect(nav).toBeVisible();
  await expect(nav.getByRole('link')).toHaveText([
    'FM',
    'Sobre',
    'Experiência',
    'Projetos',
    'Stack',
    'Contato',
    'EN',
  ]);

  await expect(page.getByRole('heading', { level: 1, name: 'Felipe Magalhães' })).toBeVisible();
  await expect(page.locator('.hero .kicker')).toHaveText('Aberto a conversas · São Paulo');
  await expect(page.locator('.hero .rot-in span')).toHaveCount(5);
  await expect(page.locator('.hero .facts dd')).toHaveText([
    'MXM Sistemas',
    'Arquitetura de Software · FIAP',
    '.NET · DDD · AWS',
  ]);
  await expect(page.getByRole('link', { name: /ir para a seção Sobre$/ })).toBeVisible();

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
  await expect(xp.getByRole('button', { name: /MXM Sistemas/ })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await expect(xp.getByText('Modernização de legado')).toBeVisible();

  const pj = page.locator('#projetos');
  await expect(pj.getByRole('heading', { level: 2, name: 'Trabalhos selecionados' })).toBeVisible();
  await expect(pj.locator('h3')).toHaveText(['ProcessaVideo', 'SlimeGoals', 'Controle de pedidos']);
  await expect(pj.locator('.pj')).toHaveClass([/purple/, /celadon/, /orchid/]);
  expect(
    await pj
      .locator('.pj')
      .evaluateAll((cards) =>
        cards.map((card) => getComputedStyle(card).getPropertyValue('--i').trim()),
      ),
  ).toEqual(['0', '1', '2']);
  await expect(pj.getByRole('img')).toHaveCount(3);
  await expect(pj.getByRole('img', { name: /^Caminho de um vídeo em sete etapas/ })).toBeVisible();
  await expect(pj.getByRole('img', { name: /^Arquitetura hexagonal/ })).toBeVisible();
  await expect(pj.getByRole('img', { name: /^Um pedido passa por quatro módulos/ })).toBeVisible();
  await expect(pj.locator('.pipe .nd')).toHaveCount(7);
  await expect(pj.locator('.pj-links a')).toHaveCount(6);

  const st = page.locator('#stack');
  await expect(
    st.getByRole('heading', { level: 2, name: 'Ferramentas do dia a dia' }),
  ).toBeVisible();
  await expect(st.locator('h3')).toHaveText(['Back-end', 'Arquitetura e nuvem', 'Front-end']);
  await expect(st.locator('.lvl li')).toHaveCount(14);
  await expect(st.locator('.lvl li').first()).toHaveText('C#experiente');
  expect(
    await st
      .locator('.lvl li')
      .evaluateAll((items) => items.map((li) => getComputedStyle(li, '::before').transform)),
  ).toEqual(Array(14).fill('none'));

  const ct = page.locator('#contato');
  await expect(ct.getByRole('heading', { level: 2 })).toHaveText('Vamos construir algo sólido?', {
    useInnerText: true,
  });
  // O formulário inteiro está no HTML, mas o botão de enviar só habilita com JavaScript (nada vai na URL).
  for (const label of ['Nome', 'E-mail', 'Empresa (opcional)', 'Mensagem']) {
    await expect(ct.getByRole('textbox', { name: label, exact: true })).toBeVisible();
  }
  await expect(ct.locator('button[type="submit"]')).toBeDisabled();
  await expect(ct.locator('form')).not.toHaveAttribute('action');
  await expect(ct.locator('.side button.copy')).toHaveText('copiar');
  await expect(ct.locator('.mail')).toHaveText('contato@felipemagalhaes.dev');
  await expect(ct.locator('.c-links a')).toHaveText(['LinkedIn', 'GitHub', 'Currículo (PDF)']);
  await expect(ct.locator('.foot > *')).toHaveText([
    '© 2026 Felipe Augusto Lopes de Carvalho Magalhães',
    'Português nativo · Inglês B1',
    'voltar ao topo ↑',
  ]);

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
