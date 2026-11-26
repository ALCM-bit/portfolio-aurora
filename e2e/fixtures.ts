import { test as base, expect } from '@playwright/test';

/**
 * Toda página aberta nos testes falha se houver exceção, console.error
 * ou aviso do Angular (NG0…, por exemplo erro de hidratação).
 */
export const test = base.extend<{ consoleGuard: void }>({
  consoleGuard: [
    async ({ page }, use) => {
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
      page.on('console', (message) => {
        const text = message.text();
        if (message.type() === 'error' || (message.type() === 'warning' && /NG0\d+/.test(text))) {
          problems.push(`${message.type()}: ${text}`);
        }
      });
      await use();
      expect(problems, 'console sem erros nem avisos do Angular').toEqual([]);
    },
    { auto: true },
  ],
});

export { expect };
