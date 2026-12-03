# Verificação da fase 1.3 — o formulário de contato

**Data:** 2026-12-03 · **PR:** #4 (`feat/fase-1.3-contato`, merge `10f36e0`) · **Ambiente:** site publicado em
`https://felipemagalhaes.dev`, preview da Vercel do PR, Chromium do Playwright (HeadlessChrome 159), Lighthouse 13.6.0.

## Critérios de aceite (SPEC §12)

| Critério                                                              | Situação                                 | Evidência                                                                    |
| --------------------------------------------------------------------- | ---------------------------------------- | ---------------------------------------------------------------------------- |
| Domínio com HTTPS; `www` redireciona                                  | ok                                       | `www` responde 308 para `https://felipemagalhaes.dev/`                       |
| Lighthouse no celular ≥ 95 nas quatro categorias                      | ok: 98 · 96 · 100 · 100 (site publicado) | [Lighthouse](#lighthouse-no-celular)                                         |
| Mensagem chega ao Outlook, fora do spam; "Responder" vai ao visitante | ok                                       | envio real em produção, conferido no Outlook                                 |
| 4º envio em 10 minutos pelo mesmo IP recebe 429                       | ok                                       | [Preview](#preview), `api/_lib/rate-limit.spec.ts`                           |
| Honeypot ou Turnstile inválido não geram e-mail                       | ok                                       | `api/_lib/handler.spec.ts` (honeypot → 202 sem Resend; token inválido → 403) |
| E-mail para `contato@felipemagalhaes.dev` chega ao Outlook            | ok                                       | enviado de um Gmail; Cloudflare Email Routing                                |
| mail-tester.com ≥ 9/10 com SPF, DKIM e DMARC válidos                  | ok: 10/10                                | teste no mail-tester.com                                                     |
| securityheaders.com nota A; nenhum cookie gravado                     | ok: A+; nenhum cookie                    | [Cookies](#cookies-e-cabeçalhos)                                             |
| O link do CV baixa o PDF                                              | ok                                       | `e2e/contact.spec.ts` (não fica mais pulado)                                 |
| README e ADRs                                                         | ok                                       | `README.md`, `docs/adr/0001` a `0006`                                        |

Os critérios de layout, tema, animações, teclado e paridade continuam os da `docs/verificacao-fase-1.2.md`; o CI os
repete em cada PR.

## Testes

- Unitários (Angular): 34 arquivos, 195 testes.
- Função e schema (`npm run test:api`): 6 arquivos, 68 testes.
- e2e: 91 passam, nenhum pulado (formulário com a API e o Turnstile simulados, axe, teclado, reduced motion).
- `npm run typecheck:api` checa os tipos também do jeito que o `@vercel/node` compila (`scripts/check-vercel-types.mjs`).

## Preview

Preview da Vercel sem `EMAIL_ENABLED` e sem `RESEND_API_KEY`, com as chaves de teste do Turnstile.
Log da função (`vercel logs`), quatro envios do mesmo navegador:

| Hora (UTC) | Status | `result`       |
| ---------- | ------ | -------------- |
| 13:20:05   | 202    | `disabled`     |
| 13:26:03   | 202    | `disabled`     |
| 13:26:35   | 202    | `disabled`     |
| 13:26:58   | 429    | `rate_limited` |

## Cookies e cabeçalhos

Site publicado, aberto no Chromium headless com tela de celular; a página rolou até o Contato e focou o formulário,
o que carrega o Turnstile real (iframe de `challenges.cloudflare.com`). Depois de 8 s: nenhum cookie no contexto do
navegador (de nenhum domínio) e `localStorage` vazio.

Cabeçalhos da resposta de `/`: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options`,
`X-Content-Type-Options`, `Referrer-Policy` e `Permissions-Policy`. securityheaders.com: A+.

## Lighthouse no celular

Contra `https://felipemagalhaes.dev/`, perfil padrão do Lighthouse, mediana de 3 execuções:

| Execução    | Desempenho | Acessibilidade | Boas práticas | SEO     | LCP   |
| ----------- | ---------- | -------------- | ------------- | ------- | ----- |
| 1           | 95         | 96             | 100           | 100     | 2,2 s |
| 2           | 99         | 96             | 100           | 100     | 2,1 s |
| 3           | 98         | 96             | 100           | 100     | 2,1 s |
| **Mediana** | **98**     | **96**         | **100**       | **100** |       |

## E-mail e DNS

Registros no ar na SPEC §7. A Resend está cadastrada com `send.felipemagalhaes.dev`, o mesmo domínio do `From`,
então a assinatura DKIM alinha no modo estrito e o DMARC `p=reject` continua.
