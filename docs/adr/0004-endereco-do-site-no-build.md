# ADR 0004 — Endereço do site vindo do ambiente do build

**Status:** aceita · **Data:** 2026-11-26

## Contexto

O canonical, o `og:url`, o `og:image`, a `url` do JSON-LD, o `robots.txt` e o `sitemap.xml` precisam do
endereço absoluto do site. O domínio ainda não foi escolhido (`OPEN-QUESTIONS.md` #1), e `DOMINIO` nos
docs é só um marcador: nenhum endereço pode ser inventado. A Vercel define `VERCEL_PROJECT_PRODUCTION_URL`
no build, inclusive nos previews: o domínio próprio mais curto do projeto ou, sem domínio próprio, o
`.vercel.app`, sem o `https://`.

## Decisão

O prerender lê o endereço do ambiente do build, nesta ordem (`src/app/core/site-url.ts`):

1. `SITE_URL`, um endereço http(s) completo, para quando o canonical tiver de ser outro (por exemplo, `www`);
2. `VERCEL_PROJECT_PRODUCTION_URL`, com `https://` na frente;
3. o marcador `https://DOMINIO` de `src/app/content/site.ts`, no build local.

O valor entra no token `SITE_URL` só em `app.config.server.ts`, e o `SeoService` roda só no prerender:
nada disso vai para o bundle do navegador. Depois do `ng build`, `scripts/write-seo-files.mjs` escreve o
`robots.txt` e o `sitemap.xml` a partir do canonical gravado no HTML, para todos usarem o mesmo endereço.
Valor sem `http(s)://` derruba o build.

## Consequências

- Na Vercel, o build sai com o endereço de produção, também nos previews; a Vercel marca os previews com
  `noindex`, então o canonical apontando para produção é o comportamento certo.
- Enquanto não houver domínio próprio, o canonical é o `.vercel.app`. Quando o domínio for configurado na
  Vercel, o próximo deploy passa a usá-lo sem mudança de código.
- `robots.txt` e `sitemap.xml` não ficam em `public/`, como previa o plano: lá precisariam do domínio fixo.
- Os testes e2e calculam o valor esperado com a mesma função, então valem para qualquer ambiente.
