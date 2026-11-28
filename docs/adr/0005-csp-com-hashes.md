# ADR 0005 — CSP com hashes no vercel.json, conferido depois do build

**Status:** aceita · **Data:** 2026-11-26

## Contexto

O SPEC §12 pede CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy` e `Permissions-Policy` no
`vercel.json`, com nota A no securityheaders.com. A página tem scripts inline: o do tema no `index.html`
(antes da primeira pintura), o contrato de eventos e o bootstrap da hidratação do Angular, e o do CSS
crítico, que troca a folha de estilos completa de `media="print"` para `all`. `'unsafe-inline'` em
`script-src` anularia a proteção do CSP. O `security.autoCsp` do Angular gera os hashes, mas não funciona
com SSR nem prerender (o build para com "Cannot set both SSR and auto-CSP at the same time"). Nonce exige
um servidor por requisição, e a página não tem servidor (ADR 0001).

## Decisão

CSP fixo no `vercel.json`, com `script-src 'self'` mais o sha256 de cada script inline.
`scripts/check-csp.mjs` roda no `npm run build` (também na Vercel, pelo `buildCommand`) e reprova o build
se algum script inline de qualquer HTML gerado estiver sem hash, se sobrar hash sem script ou se houver
atributo de evento inline (`onload=…`). A mensagem traz o hash pronto para colar.
`scripts/serve-dist.mjs` aplica os mesmos cabeçalhos nos testes (`scripts/vercel-headers.mjs`), então
todo teste e2e roda com o CSP ligado e reprova qualquer violação registrada no console.

`style-src` mantém `'unsafe-inline'` (os estilos dos componentes e o CSS crítico são `<style>` inline) e
`img-src` aceita `data:` (o grão do hero é um SVG em `data:`). `X-Frame-Options: DENY` repete o
`frame-ancestors 'none'` para navegadores antigos e conta na nota do securityheaders.com.

## Consequências

- Mudar o script de tema, atualizar o Angular ou criar um evento com replay (o `submit` do formulário da
  fase 1.3, por exemplo) muda os hashes: o build falha e diz o que colar no `vercel.json`.
- O Turnstile da fase 1.3 vai precisar ser liberado no CSP (script e iframe de `challenges.cloudflare.com`).
- A barra de ferramentas da Vercel nos previews carrega scripts de fora e fica bloqueada; desligue-a nas
  configurações do projeto para o console dos previews ficar limpo. Produção não é afetada.
- HSTS sem `preload`: a inclusão na lista dos navegadores é difícil de desfazer e o domínio não está definido.
- `Permissions-Policy` só lista recursos que o Chrome reconhece; nomes desconhecidos viram erro no console,
  que o Lighthouse desconta em Boas práticas.
