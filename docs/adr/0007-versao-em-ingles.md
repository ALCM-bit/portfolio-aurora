# ADR 0007 — Versão em inglês em `/en`: duas páginas prerenderizadas num build só

**Status:** aceita · **Data:** 2026-12-03

## Contexto

Desde a v1, todo texto do site é um `LocalizedText = { pt, en }` em `src/app/content/` e nenhum componente
tem texto solto no template. A fase 2 (SPEC §2) pede a versão em inglês. O site é estático (prerender), o
JS inicial tem de ficar abaixo de 150 KB gzip (ADR 0006) e o HTML de cada idioma precisa mostrar todo o
conteúdo sem JavaScript, para buscadores e pré-visualizações de link.

## Decisão

**Um build, duas páginas prerenderizadas:** `/` (português) e `/en` (inglês), com o mesmo `App`.

- O idioma sai do **caminho da URL**: o token `LANG` (`core/lang.ts`) lê o `PlatformLocation`, que dá o
  mesmo resultado no prerender e no navegador, então a hidratação não diverge. O `localize` escolhe `pt` ou
  `en` do `LocalizedText`.
- O **Router entra só em `app.config.server.ts`**, com rotas sem componente, para o prerender descobrir a
  rota `en`. O navegador não carrega o Router.
- A URL é **sem barra no fim**: `/en`. `/en/` responde 308 para `/en` (`"trailingSlash": false` no
  `vercel.json`; o `serve-dist` imita isso).
- Trocar de idioma é um **link comum** no menu (`EN` em `/`, `PT` em `/en`): carrega a outra página, sem
  navegação SPA.
- **Sem redirecionamento por `Accept-Language`:** `/` é sempre português. Cada página tem `canonical`
  próprio e três `hreflang` (`pt-BR` para `/`, `en` para `/en`, `x-default` para `/`); o `sitemap.xml` lista
  as duas com as alternativas; `og:locale`, JSON-LD e a imagem de compartilhamento (`og-image-en.png`)
  seguem o idioma da página.

## Alternativas

- **i18n do Angular (`$localize` e XLIFF, um build por idioma):** é o caminho oficial, mas exige extrair e
  manter arquivos XLIFF, marcar cada texto com `i18n` ou `$localize` (o conteúdo já está tipado em
  `LocalizedText`) e gera um build com uma pasta de saída por idioma (cada uma com o seu bundle). O ganho (bundle só com um idioma) vale
  pouco para duas páginas de texto curto.
- **Idioma num signal, com troca sem recarregar:** exigiria o Router (ou estado global) no navegador, um
  prerender que não distingue o idioma na URL (ruim para SEO e `hreflang`) e troca de `lang`, título e metadados
  em tempo de execução. A página nova por link é mais simples, mais robusta e cabe no orçamento de JS.

## Consequências

- Os dois idiomas vão no bundle do navegador: cerca de 2,6 KB gzip a mais; o JS inicial continua abaixo de
  150 KB. Medido com `ng build` ("Initial total", transferência estimada em gzip): 104,60 KB nesta
  branch contra 102,04 KB na `main`.
- Como a página usa `<base href="/">`, um `#sobre` solto levaria ao `/` em português. Todo link `<a>` para
  âncora da própria página usa `sectionHref(lang, id)`, que mantém a página do idioma. Referências SVG
  (`<textPath href="#bp">`) ficam como fragmento puro: são sempre locais ao documento, e com caminho
  completo (`/en#bp`) o navegador as trata como externas quando a URL tem query string (`?utm_source=...`),
  e o texto do selo do hero some.
- Uma terceira página (ou um idioma novo) exige rota no servidor, `hreflang` e entrada no sitemap, além do
  texto em todo o conteúdo e da imagem de compartilhamento.
- O CV em PDF existe só em português; em `/en` o rótulo avisa ("Résumé (PDF, in Portuguese)") até haver um
  PDF em inglês.
- O Lighthouse e o axe passam a rodar em `/` e `/en`; o tempo do CI cresce.
