import { defineConfig, devices } from '@playwright/test';

const PORT = 4300;

/**
 * Os testes rodam contra o HTML do prerender (rode `npm run build` antes).
 * - projeto "e2e": critérios de aceite (layout, tema, sem JS…)
 * - projeto "parity": compara o build com reference/aurora.html e grava imagens em test-results/parity
 */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results/playwright',
  fullyParallel: true,
  forbidOnly: !!process.env['CI'],
  // No CI, o reporter do GitHub anota as falhas no próprio PR.
  reporter: process.env['CI'] ? [['github'], ['list']] : [['list']],
  use: {
    ...devices['Desktop Chrome'],
    baseURL: `http://localhost:${PORT}`,
  },
  webServer: {
    command: 'node scripts/serve-dist.mjs',
    port: PORT,
    reuseExistingServer: !process.env['CI'],
    env: { PORT: String(PORT) },
  },
  projects: [
    { name: 'e2e', testIgnore: /parity\.spec\.ts/ },
    { name: 'parity', testMatch: /parity\.spec\.ts/, timeout: 180_000 },
  ],
});
