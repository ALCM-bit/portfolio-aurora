import { existsSync } from 'node:fs';
import { test, expect } from './fixtures';

const EMAIL = 'contato@felipemagalhaes.dev';
const copyButton = '#contato .side button.copy';
const status = '#contato .side [aria-live="polite"]';

test('o botão copia o e-mail, mostra "copiado!" e volta a "copiar e-mail" depois de 1,8 s', async ({
  page,
  context,
}) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('/');
  const button = page.locator(copyButton);
  await expect(button).toHaveText('copiar');
  await button.click();
  await expect(button).toHaveText('copiado!');
  await expect(page.locator(status)).toHaveText('copiado!');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(EMAIL);
  await expect(button).toHaveText('copiar', { timeout: 4000 });
  await expect(page.locator(status)).toHaveText('');
});

const blocked = {
  'o navegador recusa a cópia': () =>
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new DOMException('negado', 'NotAllowedError')) },
    }),
  'não existe a API de clipboard (página em http)': () =>
    Object.defineProperty(navigator, 'clipboard', { value: undefined }),
};
for (const [when, block] of Object.entries(blocked)) {
  test(`quando ${when}, o e-mail fica selecionado e o botão diz "selecionado"`, async ({
    page,
  }) => {
    await page.addInitScript(block);
    await page.goto('/');
    await page.locator(copyButton).click();
    await expect(page.locator(copyButton)).toHaveText('selecionado');
    await expect(page.locator(status)).toHaveText('selecionado');
    expect(await page.evaluate(() => getSelection()?.toString())).toBe(EMAIL);
  });
}

test('o link do currículo baixa o PDF', async ({ page }) => {
  test.skip(!existsSync('public/cv-felipe-magalhaes.pdf'), 'O PDF ainda não está em public/.');
  await page.goto('/');
  const [download] = await Promise.all([
    page.waitForEvent('download'),
    page.locator('#contato .c-links > a[download]').click(),
  ]);
  expect(download.suggestedFilename()).toBe('cv-felipe-magalhaes.pdf');
});

test("abaixo da dobra, a linha de contato e a marca d'água começam transparentes e aparecem ao rolar", async ({
  page,
}) => {
  await page.goto('/');
  const opacity = (selector: string) =>
    page.locator(selector).evaluate((el) => getComputedStyle(el).opacity);
  expect([await opacity('#contato .c-grid'), await opacity('#contato .wordmark')]).toEqual([
    '0',
    '0',
  ]);
  await page.locator('#contato .foot').scrollIntoViewIfNeeded();
  await expect.poll(() => opacity('#contato .c-grid')).toBe('1');
  await expect.poll(() => opacity('#contato .wordmark')).toBe('0.5');
});

test('as setas dos links são decorativas: o leitor de tela ouve só o texto do link', async ({
  page,
}) => {
  await page.goto('/');
  const cdp = await page.context().newCDPSession(page);
  const { nodes } = await cdp.send('Accessibility.getFullAXTree');
  const links = nodes.filter((node) => node.role?.value === 'link').map((node) => node.name?.value);
  expect(links).toEqual(expect.arrayContaining(['LinkedIn', 'GitHub', 'Currículo (PDF)']));
  expect(links.filter((name) => /[↗↓]/.test(String(name)))).toEqual([]);
});

test('o botão redondo de enviar tem 124 px, como o .mag de celular do protótipo', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  const box = await page.locator('#contato button[type="submit"]').boundingBox();
  expect([box?.width, box?.height]).toEqual([124, 124]);
});
