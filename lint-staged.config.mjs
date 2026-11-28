import { defineConfig } from 'lint-staged/config';

// Roda no pre-commit (.husky/pre-commit), só nos arquivos em stage. O que o ESLint e o Prettier
// corrigem sozinhos entra no commit; erro que sobra bloqueia o commit.
const lintable = '*.{ts,mts,js,mjs,html}';

export default defineConfig({
  // Em sequência no mesmo arquivo: primeiro o lint (com --fix), depois a formatação.
  // --no-warn-ignored: arquivos fora do lint (docs/, reference/) passam sem aviso.
  [lintable]: [
    'eslint --fix --max-warnings=0 --no-warn-ignored',
    'prettier --write --ignore-unknown',
  ],
  // O resto (CSS, JSON, Markdown…): só o Prettier. Os dois globs não se cruzam, então podem rodar juntos.
  [`!(${lintable})`]: 'prettier --write --ignore-unknown',
});
