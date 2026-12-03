# Portfólio Felipe Magalhães — tema Aurora

Site de uma página: Angular com prerender (HTML estático, sem servidor Node), publicado na Vercel.
O visual segue o protótipo aprovado em `reference/aurora.html`.

**Situação:** fase 1.2 (o site), fase 1.3 (o formulário de contato: a função `api/contact.ts` e o formulário na
seção Contato) e a versão em inglês em `/en` (fase 2) no ar, verificadas em `docs/verificacao-fase-1.2.md`,
`docs/verificacao-fase-1.3.md` e `docs/verificacao-fase-2-en.md`.

## Requisitos

- Node 24 (feito com a 24.19) e npm 11.
- Os testes e2e, a paridade e o Lighthouse usam o Chromium do Playwright. Na primeira vez:
  `npx playwright install chromium`.

## Rodar

```bash
npm ci
npm start              # desenvolvimento em http://localhost:4200
npm run build          # build com prerender em dist/portfolio/browser
npm run serve:dist     # serve o build em http://localhost:4300 como a Vercel serviria (inglês em /en)
npx vercel dev         # página e função api/contact juntas (precisa de `npx vercel link` uma vez)
```

O `npm run build` passa a chave pública do Turnstile para o bundle (`scripts/ng-build.mjs`): vem de
`NG_APP_TURNSTILE_SITE_KEY` e, sem ela, usa a chave de teste do Cloudflare, que sempre passa. Na produção da
Vercel, a falta da variável reprova o build.

O `npm run build` também gera o `robots.txt` e o `sitemap.xml` e reprova o build se:

- um script inline não estiver liberado no CSP do `vercel.json` (o erro mostra o hash que falta);
- aparecer algum segredo em `dist/`: o formato de chave da Resend, o nome das variáveis secretas ou o valor
  delas, quando estão no ambiente do build.

A versão em inglês é a página `/en`: com `npm run serve:dist` abra `http://localhost:4300/en` (`/en/` redireciona
para `/en`, como na Vercel). No `npm start` (sem o prerender), confira o inglês só pelo `serve:dist`.

O `serve:dist` aplica os cabeçalhos do `vercel.json` (inclusive o CSP), comprime como a Vercel e responde o
script do Web Analytics com um arquivo vazio. Ele só atende esta máquina (127.0.0.1), não a rede local.
No `npm start`, esses cabeçalhos não valem.

## Testar

```bash
npm test                                                     # unitários (Vitest)
npm test -- --include 'src/app/sections/hero/*.spec.ts'      # só alguns arquivos
npm run test:api                                             # função api/contact e schema (Vitest no Node)
npm run typecheck:api                                        # tipos da função e do schema
npm run build && npm run e2e                                 # e2e (Playwright) contra o build
npx playwright test --project=e2e e2e/keyboard.spec.ts       # um arquivo e2e
npx playwright test --project=e2e -g 'tema'                  # e2e pelo nome do teste
npm run typecheck:e2e                                        # tipos dos testes e2e e dos scripts
```

O e2e sobe o `serve:dist` na porta 4300 sozinho. Se já houver um servidor nessa porta, ele é reaproveitado.
O e2e testa o build: depois de mudar o código, rode `npm run build` de novo.

A verificação completa, na ordem usada para fechar a fase:

```bash
npm run lint && npm run format:check && npm test && npm run test:api && npm run typecheck:api && \
  npm run build && npm run typecheck:e2e && npm run e2e
```

Nos e2e, o Turnstile e a função `api/contact` são simulados (`e2e/turnstile-stub.ts`): nenhum teste vai ao
Cloudflare nem manda e-mail.

Duas ferramentas de revisão rodam à parte:

- **`npm run parity`** compara o build com o protótipo, seção por seção, em 390, 768, 1280 e 1440 px, nos dois
  temas. Grava as imagens `[protótipo | build | diferença]` em `test-results/parity/`. Pode ser filtrada com
  `PARITY_WIDTHS=390,1440`, `PARITY_THEMES=dark` e `PARITY_SECTIONS=hero`. Precisa de internet, porque o
  protótipo carrega as fontes do Google.
- **`npm run lighthouse`** mede o build no perfil de celular. Roda 3 vezes, gravando os relatórios em
  `test-results/lighthouse/`, e falha se a mediana de desempenho, acessibilidade, boas práticas ou SEO ficar
  abaixo de 95, em cada página: `LIGHTHOUSE_PATHS` lista os caminhos (padrão `/,/en`; por exemplo
  `LIGHTHOUSE_PATHS=/en npm run lighthouse`) e `LIGHTHOUSE_RUNS` as execuções por página. Os relatórios de `/en`
  levam o prefixo `en-` (`en-run-N.html`). Rode `npm run build` antes.

## Lint e formatação

```bash
npm run lint                                                 # ESLint (angular-eslint): src, e2e, scripts e configs
npm run format                                               # Prettier reescreve os arquivos
npm run format:check                                         # Prettier só confere (para o CI)
```

O Prettier não mexe em `reference/` (o protótipo). Nos templates, texto que precisa ficar colado nas tags
(o `<text>` do SVG, por exemplo) leva `<!-- prettier-ignore -->`: quebrar a linha ali cria espaço no texto.
O script inline de tema do `src/index.html` também leva, porque o CSP libera esse script pelo hash.

### Hook de pre-commit

O `npm install` (script `prepare`) liga o Husky, e cada `git commit` roda o lint-staged
(`lint-staged.config.mjs`) só nos arquivos em stage: `eslint --fix` e `prettier --write`. O que eles corrigem
sozinhos entra no commit; um erro que sobra (lint sem correção automática, arquivo que o Prettier não
consegue ler) bloqueia o commit e mantém os arquivos como estavam.

Para pular o hook numa emergência: `git commit -n`. No CI, use `HUSKY=0`.

## CI

O GitHub Actions (`.github/workflows/ci.yml`) roda em cada PR e em cada push na `main`, com quatro jobs em
paralelo:

| Job                            | Comandos                                                                                 |
| ------------------------------ | ---------------------------------------------------------------------------------------- |
| Lint, formatação e tipos       | `npm run lint`, `npm run format:check`, `npm run typecheck:e2e`, `npm run typecheck:api` |
| Testes unitários               | `npm test`, `npm run test:api`                                                           |
| Build e e2e (Playwright + axe) | `npm run build`, `npm run e2e`                                                           |
| Lighthouse no celular          | `npm run build`, `npm run lighthouse`                                                    |

Se o e2e falhar, os resultados do Playwright ficam como artefato `playwright-results` por 7 dias. Os relatórios
do Lighthouse ficam sempre como artefato `lighthouse-reports`, também por 7 dias.

## Editar

- **Textos:** ficam em `src/app/content/`. Cada texto visível é `{ pt, en? }`, já pronto para a versão em inglês
  da fase 2. Os componentes não têm texto solto.
- **Imagens geradas:** o `og-image.png`, os favicons e o `apple-touch-icon.png` saem de `npm run images`.
  Rode de novo se o nome ou as cores mudarem.
- **Script inline:** ao mudar o script de tema em `src/index.html`, o hash dele no CSP do `vercel.json` muda
  também. O `npm run build` falha e mostra o valor novo. O mesmo acontece se uma atualização do Angular mudar
  os scripts que ele próprio põe na página (ADR 0005).

## Publicar (Vercel)

O `vercel.json` já define a instalação (`npm ci`, que instala exatamente o lockfile e falha se ele divergir do
`package.json`), o comando de build, a pasta publicada e os cabeçalhos de segurança. O `engines` do
`package.json` fixa o Node 24. O repositório já está no GitHub; para publicar (fase 1.1):

1. Importe o repositório na Vercel (plano Hobby). Cada PR ganha um preview, que a Vercel marca com `noindex`.
   O merge na `main` publica em produção.
2. O endereço do site (canonical, `og:url`, sitemap) vem do ambiente do build, nesta ordem (ADR 0004):
   - `SITE_URL`, se definida;
   - o domínio de produção do projeto na Vercel;
   - o marcador `https://DOMINIO`, só no build local.

   Em produção, o domínio é `felipemagalhaes.dev`.

   Defina `SITE_URL` apenas se o canonical tiver de ser outro, como o `www`.

3. No painel da Vercel:
   - ligue o Web Analytics, que não usa cookies;
   - desligue a Vercel Toolbar nos previews, porque o CSP a bloqueia (ADR 0005).
4. Configure o domínio no projeto da Vercel, com o DNS no Cloudflare (SPEC §7).

### Formulário de contato (fase 1.3)

A função `api/contact.ts` lê as variáveis abaixo (SPEC §10). Marque as secretas como **Sensitive** na Vercel.

| Variável                                              | Produção                                       | Preview                               |
| ----------------------------------------------------- | ---------------------------------------------- | ------------------------------------- |
| `NG_APP_TURNSTILE_SITE_KEY`                           | chave de site real (pública, vai no bundle)    | `1x00000000000000000000AA`            |
| `TURNSTILE_SECRET_KEY`                                | chave secreta real                             | `1x0000000000000000000000000000000AA` |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | banco do Upstash                               | o mesmo banco                         |
| `RESEND_API_KEY`                                      | chave só de envio, restrita ao domínio         | não definir                           |
| `CONTACT_FROM`                                        | `Portfólio <contato@send.felipemagalhaes.dev>` | não definir                           |
| `CONTACT_TO`                                          | a caixa que recebe as mensagens                | não definir                           |
| `EMAIL_ENABLED`                                       | `true`                                         | não definir (202 sem enviar)          |

As chaves do Upstash levam o ambiente no prefixo (`contact:production:…`, `contact:preview:…`), então
produção e preview não dividem o limite. Para rodar local com `npx vercel dev`, ponha as mesmas variáveis do
preview em `.env.local` (fora do git).

## Estrutura

| Pasta                 | O que tem                                                            |
| --------------------- | -------------------------------------------------------------------- |
| `src/app/content/`    | Todo o texto do site, tipado                                         |
| `src/app/sections/`   | Um componente por seção, na ordem da página                          |
| `src/app/shared/`     | Peças reusadas: canvas da aurora, diagramas, relógio                 |
| `src/app/directives/` | Revelação, contagem, spotlight, magnético, scroll spy                |
| `src/app/core/`       | Tema, reduced motion, o laço único de rolagem, SEO, endereço do site |
| `src/styles/`         | Tokens de cor, fontes e estilos globais                              |
| `scripts/`            | Checagens do build, servidor local, geração de imagens, Lighthouse   |
| `api/`                | A função `api/contact` (Vercel Function); a lógica em `api/_lib/`    |
| `shared/`             | O schema `zod/mini` do contato, usado pelo front e pela função       |
| `e2e/`                | Testes Playwright e a ferramenta de paridade                         |

## Documentação

| Arquivo                         | Para quê                                                                      |
| ------------------------------- | ----------------------------------------------------------------------------- |
| `docs/SPEC.md`                  | Escopo, arquitetura, formulário, DNS, SEO, CI/CD, fases e critérios de aceite |
| `docs/DESIGN.md`                | Cores dos dois temas, tipografia, seções e as 27 animações                    |
| `docs/adr/`                     | Decisões de arquitetura (0001 a 0007)                                         |
| `docs/verificacao-fase-1.2.md`  | Critérios de aceite, Lighthouse, acessibilidade e paridade da fase 1.2        |
| `docs/verificacao-fase-1.3.md`  | Critérios de aceite e testes em produção do formulário de contato (fase 1.3)  |
| `docs/verificacao-fase-2-en.md` | Critérios de aceite e Lighthouse da versão em inglês (`/en`)                  |
| `reference/aurora.html`         | O protótipo aprovado; abra no navegador                                       |
| `CLAUDE.md`                     | Instruções para o Claude Code neste repositório                               |
