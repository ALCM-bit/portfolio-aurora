import { defineConfig } from 'vitest/config';

/** Testes da função api/contact e do schema compartilhado: rodam no Node, fora do `ng test`. */
export default defineConfig({
  test: {
    environment: 'node',
    include: ['api/**/*.spec.ts', 'shared/**/*.spec.ts'],
  },
});
