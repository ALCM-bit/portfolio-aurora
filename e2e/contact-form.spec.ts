import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { expect, test } from './fixtures';
import { contact } from '../src/app/content';
import { stubContactApi, stubTurnstile } from './turnstile-stub';

/**
 * Formulário de contato (SPEC §6, critérios do §12) contra o build, com a função /api/contact e o
 * Turnstile simulados: nenhum teste vai à rede nem manda e-mail.
 */

const FILLED = {
  Nome: 'Ana Souza',
  'E-mail': 'ana@example.com',
  'Empresa (opcional)': 'Acme',
  Mensagem: 'Olá, Felipe! Vi o portfólio e quero conversar.',
};
const SUCCESS = 'Mensagem enviada. Respondo em até 2 dias úteis.';
const FAILED = 'Não consegui enviar agora. Escreva direto para o e-mail ao lado.';

const form = (page: Page) => page.locator('#contato form');
const field = (page: Page, name: string) => form(page).getByRole('textbox', { name, exact: true });
/** O botão de enviar; pelo tipo, porque o nome muda para "Enviando…" durante o envio. */
const submit = (page: Page) => form(page).locator('button[type="submit"]');
/** O Chrome registra no console as respostas 4xx/5xx da API simulada: esperado nestes testes. */
const API_STATUS = /Failed to load resource: the server responded with a status of (400|429|502)/;
const outcome = (page: Page) => form(page).locator('[aria-live="polite"]');

async function fill(page: Page, values: Record<string, string> = FILLED) {
  for (const [name, value] of Object.entries(values)) await field(page, name).fill(value);
}

/** Pedidos feitos ao Cloudflare desde que a página abriu. */
function turnstileRequests(page: Page): () => number {
  let count = 0;
  page.on('request', (request) => {
    if (request.url().startsWith('https://challenges.cloudflare.com/')) count++;
  });
  return () => count;
}

test('o Turnstile só carrega no primeiro foco dentro do formulário', async ({ page }) => {
  const requests = turnstileRequests(page);
  await page.goto('/');
  await page.locator('#contato .foot').scrollIntoViewIfNeeded();
  await page.waitForTimeout(300);
  expect(requests()).toBe(0);
  await field(page, 'Nome').focus();
  await expect.poll(requests).toBe(1);
  await field(page, 'E-mail').focus();
  await page.waitForTimeout(200);
  expect(requests()).toBe(1);
});

test('envio feliz só com o teclado: manda os campos, o honeypot vazio e o token', async ({
  page,
}) => {
  const received = await stubContactApi(page, 202);
  await page.goto('/');
  await field(page, 'Nome').focus();
  for (const value of Object.values(FILLED)) {
    await page.keyboard.type(value);
    await page.keyboard.press('Tab');
  }
  await expect(submit(page)).toBeFocused();
  await page.keyboard.press('Enter');

  await expect(outcome(page)).toHaveText(SUCCESS);
  expect(received()).toEqual([
    {
      name: FILLED.Nome,
      email: FILLED['E-mail'],
      company: FILLED['Empresa (opcional)'],
      message: FILLED.Mensagem,
      website: '',
      turnstileToken: expect.stringMatching(/^e2e-token-/),
    },
  ]);
  for (const name of Object.keys(FILLED)) await expect(field(page, name)).toHaveValue('');
});

test.describe(() => {
  test.use({ consoleAllow: [API_STATUS] });
  test('400 do servidor: a mensagem aparece sob o campo e o foco vai para ele', async ({
    page,
  }) => {
    await stubContactApi(page, 400, { ok: false, errors: { email: 'invalid' } });
    await page.goto('/');
    await fill(page);
    await submit(page).click();
    await expect(form(page).locator('#cf-email-error')).toHaveText('Confira o e-mail.');
    await expect(field(page, 'E-mail')).toBeFocused();
    await expect(field(page, 'E-mail')).toHaveAttribute('aria-invalid', 'true');
  });
});

test.describe(() => {
  test.use({ consoleAllow: [API_STATUS] });
  test('429: avisa para tentar depois e mantém o texto', async ({ page }) => {
    await stubContactApi(page, 429, { ok: false, error: 'rate_limited' });
    await page.goto('/');
    await fill(page);
    await submit(page).click();
    await expect(outcome(page)).toHaveText('Muitas tentativas. Tente de novo em alguns minutos.');
    await expect(field(page, 'Mensagem')).toHaveValue(FILLED.Mensagem);
  });
});

test.describe(() => {
  test.use({ consoleAllow: [API_STATUS] });
  test('502: avisa para usar o e-mail ao lado e mantém o texto', async ({ page }) => {
    await stubContactApi(page, 502, { ok: false, error: 'send_failed' });
    await page.goto('/');
    await fill(page);
    await submit(page).click();
    await expect(outcome(page)).toHaveText(FAILED);
    for (const [name, value] of Object.entries(FILLED))
      await expect(field(page, name)).toHaveValue(value);
  });
});

test.describe('com o script do Turnstile bloqueado', () => {
  test.use({ consoleAllow: [/challenges\.cloudflare\.com|ERR_BLOCKED_BY_CLIENT|Failed to load/] });

  test('o envio falha sem travar, mantém o texto e não chama a API', async ({ page }) => {
    await stubTurnstile(page, { fail: true });
    const received = await stubContactApi(page, 202);
    await page.goto('/');
    await fill(page);
    await submit(page).click();
    await expect(outcome(page)).toHaveText(FAILED);
    await expect(field(page, 'Nome')).toHaveValue(FILLED.Nome);
    expect(received()).toEqual([]);
    await expect(submit(page)).toBeEnabled();
  });
});

test('clique duplo rápido manda uma requisição só', async ({ page }) => {
  const received = await stubContactApi(page, 202, { ok: true }, 800);
  await page.goto('/');
  await fill(page);
  await submit(page).dblclick();
  await expect(submit(page)).toHaveAttribute('aria-disabled', 'true');
  await expect(submit(page)).toHaveText('Enviando…');
  await expect(outcome(page)).toHaveText(SUCCESS);
  expect(received()).toHaveLength(1);
});

for (const width of [1280, 768]) {
  test(`em ${width}px, um erro no e-mail não desalinha os campos Nome e E-mail`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    // Os dois topos no mesmo quadro: a rolagem suave muda a posição entre duas medidas separadas.
    const gap = () =>
      page.evaluate(() => {
        const top = (id: string) => document.getElementById(id)!.getBoundingClientRect().top;
        return Math.abs(top('cf-name') - top('cf-email'));
      });
    expect(await gap()).toBeLessThanOrEqual(1);
    await field(page, 'E-mail').fill('a@b');
    await field(page, 'E-mail').blur();
    await expect(form(page).locator('#cf-email-error')).toBeVisible();
    expect(await gap()).toBeLessThanOrEqual(1);
  });
}

for (const width of [360, 768, 1280, 1920]) {
  test(`com erros visíveis, nada rola na horizontal em ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await submit(page).click();
    await expect(form(page).locator('.msg')).toHaveCount(3);
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    );
    expect(overflow).toBe(0);
  });
}

test('nenhum cookie depois de focar o formulário e enviar', async ({ page, context }) => {
  await stubContactApi(page, 202);
  await page.goto('/');
  await fill(page);
  await submit(page).click();
  await expect(outcome(page)).toHaveText(SUCCESS);
  expect(await context.cookies()).toEqual([]);
  expect(await page.evaluate(() => document.cookie)).toBe('');
});

test('com reduced motion, o envio funciona e o botão não segue o ponteiro', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await stubContactApi(page, 202);
  await page.goto('/');
  await fill(page);
  const box = (await submit(page).boundingBox())!;
  await page.mouse.move(box.x + box.width / 2 + 20, box.y + box.height / 2 + 20);
  await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2 + 30);
  expect(await submit(page).evaluate((el) => el.style.transform)).toBe('');
  await submit(page).click();
  await expect(outcome(page)).toHaveText(SUCCESS);
});

for (const scheme of ['dark', 'light'] as const) {
  test(`o axe não acha violação no formulário cheio de erros (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: 'reduce' });
    await page.goto('/');
    await field(page, 'E-mail').fill('a@b');
    await submit(page).click();
    await expect(form(page).locator('.msg')).toHaveCount(3);
    const { violations } = await new AxeBuilder({ page })
      .include('#contato')
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();
    expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`)).toEqual(
      [],
    );
  });
}

test('a região de aviso já está na árvore de acessibilidade antes do resultado', async ({
  page,
}) => {
  await page.goto('/');
  // Uma região aria-live que entra na árvore já com o texto muitas vezes não é anunciada.
  expect(await outcome(page).evaluate((el) => getComputedStyle(el).display)).not.toBe('none');
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  expect(nodes.some((node) => node.properties?.some((p) => p.name === 'live'))).toBe(true);
});

test('enviando pelo teclado, o foco fica no botão do começo ao fim', async ({ page }) => {
  await stubContactApi(page, 202, { ok: true }, 600);
  await page.goto('/');
  await fill(page);
  await submit(page).focus();
  await page.keyboard.press('Enter');
  await expect(submit(page)).toHaveText('Enviando…');
  await expect(submit(page)).toBeFocused();
  await expect(outcome(page)).toHaveText(SUCCESS);
  await expect(submit(page)).toBeFocused();
});

test.describe('em inglês (/en)', () => {
  const text = contact.form;
  const FILLED_EN = {
    [text.fields.name.en]: 'Ana Souza',
    [text.fields.email.en]: 'ana@example.com',
    [`${text.fields.company.en} ${text.optional.en}`]: 'Acme',
    [text.fields.message.en]: 'Hello, Felipe! I saw your portfolio and would like to talk.',
  };

  test('rótulos, botão e erro de campo em inglês', async ({ page }) => {
    await page.goto('/en');
    for (const name of Object.keys(FILLED_EN)) await expect(field(page, name)).toBeVisible();
    await expect(submit(page)).toHaveAccessibleName(text.submit.en);
    await field(page, text.fields.email.en).fill('a@b');
    await submit(page).click();
    await expect(form(page).locator('#cf-email-error')).toHaveText(text.errors.email.invalid.en);
    await expect(form(page).locator('#cf-name-error')).toHaveText(text.errors.name.required.en);
  });

  test('envio feliz mostra o sucesso em inglês', async ({ page }) => {
    await stubContactApi(page, 202);
    await page.goto('/en');
    for (const [name, value] of Object.entries(FILLED_EN)) await field(page, name).fill(value);
    await submit(page).click();
    await expect(outcome(page)).toHaveText(text.success.en);
  });

  test.describe(() => {
    test.use({ consoleAllow: [API_STATUS] });
    test('429 mostra o aviso em inglês e mantém o texto', async ({ page }) => {
      await stubContactApi(page, 429, { ok: false, error: 'rate_limited' });
      await page.goto('/en');
      for (const [name, value] of Object.entries(FILLED_EN)) await field(page, name).fill(value);
      await submit(page).click();
      await expect(outcome(page)).toHaveText(text.rateLimited.en);
      await expect(field(page, text.fields.message.en)).toHaveValue(
        FILLED_EN[text.fields.message.en],
      );
    });
  });
});
