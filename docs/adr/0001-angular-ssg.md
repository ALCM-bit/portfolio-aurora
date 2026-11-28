# ADR 0001 — Angular com prerender (SSG)

**Status:** aceita · **Data:** 2026-11-06

## Contexto

O conteúdo do portfólio só muda quando há push. LinkedIn, WhatsApp e buscadores precisam ler o HTML
sem executar JavaScript. O autor quer que o site também mostre sua stack (Angular).

## Decisão

Angular (standalone, signals) com `@angular/ssr` em `outputMode: "static"`. Cada rota vira HTML no build
e é servida pela CDN da Vercel. Depois da hidratação, a página se comporta como SPA.

## Consequências

- Preview de link e SEO funcionam; nenhuma infraestrutura de servidor para a página.
- Todo código que depende do navegador fica em `afterNextRender` ou atrás de `isPlatformBrowser`.
- SSR por requisição foi descartado: não há conteúdo por usuário.
