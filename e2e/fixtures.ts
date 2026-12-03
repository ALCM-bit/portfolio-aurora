import { test as base, expect } from '@playwright/test';
import { stubTurnstile } from './turnstile-stub';

/**
 * Toda página aberta nos testes falha se houver exceção, console.error
 * ou aviso do Angular (NG0…, por exemplo erro de hidratação).
 * `consoleAllow` libera erros esperados por um teste (por exemplo, o script do Turnstile bloqueado).
 * O Turnstile é sempre simulado: nenhum teste vai ao Cloudflare.
 */
export const test = base.extend<{
  consoleAllow: RegExp[];
  consoleGuard: void;
  turnstile: void;
}>({
  consoleAllow: [[], { option: true }],
  consoleGuard: [
    async ({ page, consoleAllow }, use) => {
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(`pageerror: ${error.message}`));
      page.on('console', (message) => {
        const text = message.text();
        if (consoleAllow.some((pattern) => pattern.test(text))) return;
        if (message.type() === 'error' || (message.type() === 'warning' && /NG0\d+/.test(text))) {
          problems.push(`${message.type()}: ${text}`);
        }
      });
      await use();
      expect(problems, 'console sem erros nem avisos do Angular').toEqual([]);
    },
    { auto: true },
  ],
  turnstile: [
    async ({ page }, use) => {
      await stubTurnstile(page);
      await use();
    },
    { auto: true },
  ],
});

export { expect };
