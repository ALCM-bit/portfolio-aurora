# Verificação da fase 2 — versão em inglês (`/en`)

**Data:** 2026-12-03 · **PR:** #6 (`feat/fase-2-en`, merge `93b3d28`) · **Ambiente:** site publicado em
`https://felipemagalhaes.dev`, preview da Vercel do PR, Chromium do Playwright, Lighthouse 13.6.0.
Decisão de arquitetura: ADR 0007.

## Critérios de aceite do `/en` (SPEC §12)

| Critério                                                                | Situação                                 | Evidência                                                               |
| ----------------------------------------------------------------------- | ---------------------------------------- | ----------------------------------------------------------------------- |
| O HTML de `/en`, com JavaScript desligado, mostra as seções em inglês   | ok                                       | `e2e/en.spec.ts` (`sem JavaScript`)                                     |
| `/en/` responde 308 para `/en`                                          | ok                                       | [Site publicado](#site-publicado); `vercel.json` `trailingSlash: false` |
| Cada página tem `canonical` e `hreflang` (`pt-BR`, `en`, `x-default`)   | ok                                       | [Site publicado](#site-publicado); `e2e/seo.spec.ts`                    |
| Lighthouse no celular ≥ 95 nas quatro categorias também em `/en`        | ok: 97 · 96 · 100 · 100 (site publicado) | [Lighthouse](#lighthouse-no-celular)                                    |
| Nenhuma rolagem horizontal em 360, 768, 1280 e 1920 px, também em `/en` | ok                                       | `e2e/layout.spec.ts` nas duas páginas                                   |
| Axe sem violações em `/en`, nos dois temas                              | ok                                       | `e2e/a11y.spec.ts`                                                      |

Os outros critérios continuam os de `docs/verificacao-fase-1.2.md` e `docs/verificacao-fase-1.3.md`; o CI os repete
em cada PR, agora nas duas páginas.

## Testes

- Unitários (Angular): 35 arquivos, 222 testes.
- Função e schema (`npm run test:api`): 68 testes.
- e2e: 127 passam, nenhum pulado. Inclui o selo do hero com query string (`/?fbclid=…`, `/en?utm_source=…`), o
  formulário em inglês, o link de idioma pelo teclado e o tema salvo ao trocar de idioma.
- JS inicial: cerca de 2,6 KB gzip a mais que a fase 1.3 (os textos dos dois idiomas vão no bundle).

## Site publicado

| Pedido              | Resposta                                                                                |
| ------------------- | --------------------------------------------------------------------------------------- |
| `/en`               | 200, `<html lang="en">`, título em inglês, `canonical` `https://felipemagalhaes.dev/en` |
| `/en/`              | 308 para `/en`                                                                          |
| `/en/?utm_source=x` | 308 para `/en?utm_source=x`                                                             |
| `/sitemap.xml`      | `/` e `/en`, cada uma com `xhtml:link` `pt-BR`, `en` e `x-default`                      |
| `/og-image-en.png`  | 200, `image/png`; é o `og:image` de `/en` (o de `/` continua `og-image.png`)            |

Os cabeçalhos de segurança de `/en` são os mesmos de `/` (CSP, HSTS, `X-Frame-Options`, `X-Content-Type-Options`,
`Referrer-Policy` e `Permissions-Policy`).

## Lighthouse no celular

Contra o site publicado, perfil padrão do Lighthouse, mediana de 3 execuções por página:

| Página | Desempenho | Acessibilidade | Boas práticas | SEO     | LCP         |
| ------ | ---------- | -------------- | ------------- | ------- | ----------- |
| `/`    | **98**     | **96**         | **100**       | **100** | 1,5 a 2,1 s |
| `/en`  | **97**     | **96**         | **100**       | **100** | 2,1 s       |

No CI, uma execução isolada às vezes fica abaixo de 95 em qualquer das duas páginas (runner lento); a mediana não.

## Menu

O link de idioma (divergência do protótipo, DESIGN §4.1) ficou com ícone de globo e o código do outro idioma, depois
de uma divisória que separa a navegação do grupo idioma + tema. Escolhido entre quatro alternativas comparadas no
navegador.
