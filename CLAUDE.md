# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

# Portfólio Felipe Magalhães — tema Aurora

Site de portfólio de uma página para Felipe Magalhães, desenvolvedor fullstack com foco em back-end
e arquitetura (.NET, DDD, microsserviços, AWS). O design já está aprovado: `reference/aurora.html`.
A tarefa é transformar esse protótipo em um projeto Angular publicado na Vercel.

## Estado atual

A fase 1.2 (o site, sem o formulário) está na `main` desde 2026-11-26; a verificação está em
`docs/verificacao-fase-1.2.md`. O repositório está no GitHub desde 2026-11-28
(`origin` = `git@github.com:ALCM-bit/portfolio-aurora.git`) e o CI roda em cada push na `main` e em cada PR.
O site está no ar em `https://felipemagalhaes.dev` desde 2026-11-28, com o CV em PDF e o Vercel Web Analytics
ligados desde 2026-11-29; a fase 1.2 está fechada. Lighthouse no celular, no site publicado: 98 · 96 · 100 · 100.
A fase 1.3 (o formulário de contato) está no ar desde 2026-12-03 (PR #4) e fechada; a verificação está em
`docs/verificacao-fase-1.3.md` (Lighthouse 98 · 96 · 100 · 100, securityheaders A+, mail-tester 10/10).
Resend, Turnstile e Upstash configurados, com as variáveis na Vercel (SPEC §10).
A fase 2, a versão em inglês em `/en`, está no ar desde 2026-12-03 (PR #6, ADR 0007) e fechada; a verificação está em
`docs/verificacao-fase-2-en.md` (Lighthouse `/` 98 · 96 · 100 · 100, `/en` 97 · 96 · 100 · 100).
A página de detalhe por projeto saiu do escopo (SPEC §2). Próximo, quando houver: fase 3 (blog, API em .NET).

## Leia antes de começar

1. `docs/SPEC.md` — escopo, arquitetura, formulário de contato, DNS, SEO, CI/CD e critérios de aceite (§12).
2. `docs/DESIGN.md` — tokens de cor, tipografia, seções (§4, na ordem da página) e o catálogo de 27 animações (§5).
3. `src/app/content/` — todo o texto do site, já tipado.
4. `docs/adr/` — por que Angular com prerender, função serverless e Resend.
5. `docs/OPEN-QUESTIONS.md` — decisões que só o Felipe pode tomar. Pergunte antes de inventar.

O repositório é público. `docs/OPEN-QUESTIONS.md`, `docs/plans/` e `PROMPT-INICIAL.md` existem só nesta máquina
(estão em `.git/info/exclude`): não os adicione ao git nem cite esses arquivos em código ou docs versionados.

## Fonte da verdade

- **Visual e comportamento:** `reference/aurora.html`. Abra no navegador e compare lado a lado.
  Em caso de dúvida sobre cor, espaçamento ou animação, o HTML de referência manda (inclusive sobre o `DESIGN.md`).
- **Texto:** `src/app/content/`.
  Não invente números, datas, cargos, empresas nem tecnologias.
- **Arquitetura e requisitos:** `docs/SPEC.md`.
- **Divergências intencionais do protótipo:** a seção de contato ganha o formulário (SPEC §6, DESIGN §4.8),
  e o tema salva a escolha em `localStorage` (DESIGN §6). Correção de defeito do protótipo: o texto do selo
  do hero passava do círculo e era cortado; agora tem `textLength` e `letter-spacing` de `.11em`.
  O menu ganha o link de idioma (`EN` em `/`, `PT` em `/en`) antes do botão de tema (DESIGN §4.1, ADR 0007).
  O resto fica igual ao protótipo.

## Stack obrigatória

- Angular na versão estável mais recente, componentes standalone, signals, sem NgModules.
- `@angular/ssr` com prerender (`outputMode: "static"`). Nenhum servidor Node para a página.
- Vercel (plano Hobby) para hospedagem e uma Vercel Function em `api/contact.ts`.
- Resend para e-mail, Cloudflare Turnstile + honeypot contra spam, Upstash para limite por IP, `zod` para validação.
- Fontes hospedadas no projeto com `@fontsource` (Funnel Display, Funnel Sans, Fraunces itálico, Martian Mono).
  Não carregar Google Fonts em produção (LGPD e performance). O protótipo usa Google Fonts; não copie isso.
- Vercel Web Analytics (sem cookies), salvo resposta diferente em `OPEN-QUESTIONS.md` #8.

## Arquitetura (visão geral)

A estrutura de pastas completa está em SPEC §4. Os pontos que atravessam vários arquivos:

- **Conteúdo:** `src/app/content/` (profile, about, career, projects, stack).
  Todo texto visível é `LocalizedText = { pt; en }`, e a rota `/en` lê o `en`. Componentes de seção
  só leem desses arquivos; não há texto solto nos templates.
- **Idioma:** `/` é `pt` e `/en` é `en`, duas páginas prerenderizadas de um build só (ADR 0007).
  `core/lang.ts` tem o token `LANG` (lido do caminho da URL pelo `PlatformLocation`, igual no prerender e no
  navegador), `pagePath` (`'/'` ou `'/en'`) e `sectionHref(lang, id)`. Link `<a>` para uma âncora da própria página
  usa `sectionHref`: com `<base href="/">`, um `#sobre` solto levaria sempre à página em português.
  Referência SVG (`<textPath href="#bp">`) fica como fragmento puro: é sempre local, e com caminho completo
  quebra quando a URL tem query string.
  O Router existe só em `app.config.server.ts` (rotas sem componente, para o prerender achar `en`); o
  navegador não carrega o Router e trocar de idioma é um link comum, nunca navegação SPA. URL sem barra no fim.
- **Serviços em `core/` expõem signals:** `ThemeService` (`'dark' | 'light' | null` = sistema),
  `MotionService` (`prefers-reduced-motion`), `ScrollService` (progresso, velocidade e posição).
- **Um único laço de `requestAnimationFrame`** na página, dono do `ScrollService`: alimenta canvas da aurora,
  faixas, cursor e deck empilhado. Pausa quando a área sai da tela e não liga com reduced motion.
  Não crie outros listeners de scroll nem outros laços rAF.
- **Diretivas reutilizáveis** (`reveal`, `count-up`, `spotlight`, `magnetic`) cobrem as animações 11–15, 18, 24 e 26.
  A `RevealDirective` só esconde o que está abaixo da dobra, e só no navegador.
- **Tema:** atributo `data-theme` no `<html>`; escuro é o padrão. Um script inline pequeno no `index.html`
  aplica a escolha salva antes da primeira pintura (sem piscar). Trocar o tema também redesenha o canvas
  e atualiza `<meta name="theme-color">`.
- **Diagramas** (pipeline, órbita, módulos) são templates SVG Angular gerados a partir dos dados, com
  `role="img"` e `aria-label`.
- **Deck de projetos:** `position: sticky` e efeito de empilhar só com largura ≥ 901 px **e** altura ≥ 740 px.
- **Contato (fase 1.3):** `shared/contact.schema.ts` é o schema único, em `zod/mini` (o zod completo
  passava o JS inicial de 150 KB gzip; ADR 0006), importado pelo front (Signal Forms) e por `api/contact.ts`.
  A lógica da função fica em `api/_lib/handler.ts` (`createContactHandler`, testável com dependências falsas);
  `api/contact.ts` só liga os serviços reais. Os máximos contam `string.length`, como o `maxlength`. A ordem do processamento, os status HTTP (202/400/403/429/502) e os textos de cada estado
  do front estão em SPEC §6. Honeypot preenchido responde 202 sem enviar. Logar só status e id da Resend.
- **Ambientes:** `EMAIL_ENABLED=true` só em produção; preview responde 202 sem enviar. A única variável
  pública no build do Angular é `NG_APP_TURNSTILE_SITE_KEY`; todas as outras (SPEC §10) ficam na função.

## Regras

- Nada de `window`, `document`, `localStorage`, `IntersectionObserver`, `matchMedia`, `requestAnimationFrame`,
  `setInterval` (relógio) ou `canvas` fora de `afterNextRender` ou de um guard `isPlatformBrowser`.
  O prerender roda sem navegador.
- O HTML gerado pelo prerender precisa mostrar todo o conteúdo. Estados iniciais de animação
  (opacity 0, translate) só são aplicados pelo JavaScript no navegador, e só em elementos abaixo da dobra.
- Toda animação respeita `prefers-reduced-motion`: com ela ativa, a página aparece estática e completa
  (inclusive canvas, `@keyframes` dos diagramas e o laço rAF).
- Cores só por tokens CSS (`docs/DESIGN.md` §1). Os dois temas (escuro e claro) existem e o botão alterna entre eles.
  Verde-mar puro (`--sea`) só em áreas grandes; texto pequeno verde usa `#0E6B4C`.
- `letter-spacing` dos títulos em `-.005em`; valores mais negativos fazem letras da Funnel Display se tocarem.
- Acessibilidade WCAG 2.1 AA: contraste, foco visível em `--accent2`, tudo operável por teclado,
  `aria-label` nos diagramas, `aria-expanded`/`aria-controls` no acordeão, decorativos com `aria-hidden`.
- Nenhum segredo no bundle do Angular. Chaves só em variáveis de ambiente da Vercel.
  Verificação: procurar `re_` e `TURNSTILE_SECRET` dentro de `dist/`.
- Nada de rolagem horizontal entre 360 px e 2560 px.
- O domínio é `felipemagalhaes.dev` (sem `www`; o `www` redireciona). `https://DOMINIO` em `src/app/content/site.ts`
  é só o marcador do build local (ADR 0004). O e-mail público é `contato@felipemagalhaes.dev`
  (Cloudflare Email Routing para o Outlook pessoal, desde 2026-12-03).

## Comandos

Mais detalhes no `README.md`.

- `npm start` — desenvolvimento em `localhost:4200`, sem os cabeçalhos do `vercel.json`
- `npm run build` — prerender em `dist/portfolio/browser` (por `scripts/ng-build.mjs`, que injeta
  `NG_APP_TURNSTILE_SITE_KEY` ou a chave de teste), mais `robots.txt`, `sitemap.xml` e as checagens
  de CSP e de segredos. Um `ng build` sozinho apaga o `robots.txt` e o `sitemap.xml`.
- `npm run serve:dist` — serve o build na porta 4300 como a Vercel: cabeçalhos do `vercel.json` e compressão
- `npm test` — unitários (Vitest); só alguns arquivos: `npm test -- --include 'src/app/sections/hero/*.spec.ts'`
- `npm run test:api` — função `api/contact` e schema (Vitest no Node, `vitest.api.config.ts`)
- `npm run typecheck:api` — tipos de `api/` e `shared/`, e de novo com o tsconfig que a Vercel acha (`api/tsconfig.json`)
- `npm run e2e` — Playwright contra o build (rode `npm run build` antes); um arquivo:
  `npx playwright test --project=e2e e2e/keyboard.spec.ts`; um teste: acrescente `-g 'trecho do nome'`
- `npm run typecheck:e2e` — tipos dos testes e2e e dos scripts
- `npm run parity` — compara com o protótipo em 390/768/1280/1440 × dois temas; imagens em `test-results/parity/`
- `npm run lighthouse` — celular, em `/` e em `/en` (`LIGHTHOUSE_PATHS`), mediana de 3 execuções por página; falha abaixo de 95 nas quatro categorias
- `npm run images` — gera `og-image.png` e os favicons
- `npm run lint` — ESLint (angular-eslint) em `src/`, `e2e/`, `scripts/` e nos configs
- `npm run format` / `npm run format:check` — Prettier; o protótipo em `reference/` fica de fora.
  Texto que precisa ficar colado nas tags (`<text>` do SVG, script de tema do `index.html`, que entra no CSP
  por hash) leva `<!-- prettier-ignore -->`
- Pre-commit (Husky + lint-staged): `eslint --fix` e `prettier --write` nos arquivos em stage; erro bloqueia o commit
- `npx vercel dev` — roda a página e a função `api/contact` juntas (fase 1.3)

Verificação completa:
`npm run lint && npm run format:check && npm test && npm run test:api && npm run typecheck:api && npm run build && npm run typecheck:e2e && npm run e2e`.
Nos e2e, o Turnstile é simulado em toda página (fixture automática) e a função com `stubContactApi`
(`e2e/turnstile-stub.ts`).

O CI (SPEC §10) roda, nesta ordem: `npm ci` → lint + tipos → testes (componentes e `api/contact`) →
build com prerender → Playwright (rolagem horizontal, formulário com API simulada, teclado nos diagramas,
reduced motion) → Lighthouse CI (≥ 95 no celular nas quatro categorias) e axe.
Está em `.github/workflows/ci.yml`: quatro jobs em paralelo (lint/formatação/tipos, unitários com `test:api`,
build + e2e com axe, build + Lighthouse), em cada PR e push na `main`.
Actions fixadas pelo SHA do commit, com a versão em comentário.

## Como trabalhar

- Siga as fases de `docs/SPEC.md` §11 (1.1 fundação, 1.2 site, 1.3 contato). Não pule para a 1.3 antes da 1.2
  estar aceita. Na 1.2, o contato fica só com e-mail e botão de copiar, como no protótipo.
- Implemente as seções na ordem do `DESIGN.md` §4, uma por vez.
- Ao terminar cada seção, compare com `reference/aurora.html` nas larguras 390, 768, 1280 e 1440 px, nos dois temas.
- Registre decisões novas de arquitetura como ADR em `docs/adr/` (próximo número: 0008).
