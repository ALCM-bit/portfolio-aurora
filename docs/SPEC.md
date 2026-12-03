# Spec — Portfólio Felipe Magalhães (tema Aurora)

Atualizada em 25/11/2026. Substitui a spec anterior, que descrevia o design "trace" em azul.

## 1. Visão geral

Página única em Angular, gerada como HTML estático (prerender), publicada na Vercel com domínio próprio
e um formulário de contato que envia e-mail pela Resend. O design é o tema **Aurora**
(`reference/aurora.html`): visual moderno, blocos de cor grandes, muitas animações, tema escuro e claro.

**Objetivo:** posicionar Felipe como desenvolvedor focado em back-end e arquitetura
(.NET, DDD, microsserviços, AWS) e gerar contatos de recrutadores e líderes técnicos.

**Público:**

- Recrutadores técnicos, que leem em 30 a 60 segundos e procuram stack, senioridade e contato.
- Tech leads e arquitetos, que abrem os projetos e os repositórios para avaliar decisões técnicas.

**Sucesso na v1:**

- Lighthouse ≥ 95 em Performance, Acessibilidade, Boas práticas e SEO, no celular.
- O link colado no LinkedIn e no WhatsApp mostra título, descrição e imagem.
- Uma mensagem do formulário chega ao Outlook em menos de 1 minuto, fora do spam.
- Custo mensal de R$ 0, além do domínio.

## 2. Escopo

| Item                                                | v1  | Depois |
| --------------------------------------------------- | --- | ------ |
| Página única com as seções do Aurora                | sim |        |
| Todas as animações do Aurora                        | sim |        |
| Tema escuro e claro, com botão de alternar          | sim |        |
| Formulário de contato com Resend e anti-spam        | sim |        |
| Domínio próprio e e-mail encaminhado para o Outlook | sim |        |
| Open Graph, sitemap, robots, JSON-LD                | sim |        |
| Analytics sem cookies                               | sim |        |
| Link para baixar o CV em PDF                        | sim |        |
| Versão em inglês (`/en`)                            | sim |        |
| Blog ou notas técnicas                              |     | fase 3 |
| API em .NET hospedada fora da Vercel                |     | fase 3 |

Fora do escopo: CMS, login, painel administrativo e banco de dados. O conteúdo vive em arquivos TypeScript versionados.

Também fora, por decisão de 2026-12-03: página de detalhe por projeto (`/projetos/:slug`). O card do deck já mostra
contexto, requisitos, solução, diagrama da arquitetura e os links do repositório e do vídeo; uma página a mais repetiria
o card e pediria texto novo nos dois idiomas. O aprofundamento fica no README de cada repositório. Volta à mesa se
aparecer um projeto sem repositório público ou uma história que não caiba no card.

**Diferença em relação ao protótipo:** o Aurora mostra o e-mail com um botão "copiar". No site real,
a seção de contato ganha também o formulário (seção 6). O botão de copiar continua.

## 3. Arquitetura

```
Visitante ──GET /──────────▶ CDN da Vercel ── HTML do prerender
          ──POST /api/contact▶ Vercel Function (TypeScript + zod)
                                  ├─▶ Cloudflare Turnstile (valida captcha)
                                  ├─▶ Upstash Redis (3 envios / 10 min por IP)
                                  └─▶ Resend ──▶ Outlook do Felipe
Visitante ──e-mail direto──▶ Cloudflare Email Routing (contato@felipemagalhaes.dev) ──▶ Outlook
GitHub (push na main) ──deploy──▶ Vercel
```

Só a função de contato roda código no servidor. O resto é HTML estático.

| Camada                  | Escolha                                       | Por quê                                                |
| ----------------------- | --------------------------------------------- | ------------------------------------------------------ |
| Front-end               | Angular (última estável), standalone, signals | Mostra a stack do Felipe; tipagem forte                |
| Renderização            | Prerender (SSG) com `@angular/ssr`            | HTML completo para SEO e preview de link, sem servidor |
| Hospedagem              | Vercel Hobby                                  | Grátis, domínio próprio, HTTPS e preview por PR        |
| Contato                 | Vercel Function em TypeScript + `zod`         | Guarda a chave da Resend fora do navegador             |
| E-mail de saída         | Resend                                        | API simples, plano grátis suficiente, DKIM no domínio  |
| Anti-spam               | Cloudflare Turnstile + honeypot               | Captcha grátis e quase invisível                       |
| Limite por IP           | Upstash Redis + `@upstash/ratelimit`          | Grátis e feito para serverless                         |
| DNS e e-mail de entrada | Cloudflare DNS + Email Routing                | Grátis; encaminha o e-mail do domínio                  |
| Analytics               | Vercel Web Analytics                          | Sem cookies, sem banner                                |

Os limites dos planos grátis mudam. Confira nos sites antes de começar.

## 4. Estrutura do projeto

```
portfolio/
├─ api/
│  └─ contact.ts                 # Vercel Function: POST /api/contact
├─ docs/adr/                     # decisões de arquitetura
├─ public/                       # favicon.svg, og-image.png, cv-felipe-magalhaes.pdf, robots.txt
├─ src/
│  ├─ app/
│  │  ├─ core/
│  │  │  ├─ lang.ts                  # token LANG, pagePath e sectionHref (/ e /en)
│  │  │  ├─ seo.service.ts
│  │  │  ├─ theme.service.ts         # signal com 'dark' | 'light' | null (sistema)
│  │  │  ├─ contact.service.ts
│  │  │  ├─ motion.service.ts        # prefers-reduced-motion como signal
│  │  │  └─ scroll.service.ts        # um único listener de scroll/rAF para a página
│  │  ├─ directives/
│  │  │  ├─ reveal.directive.ts      # entrada ao rolar
│  │  │  ├─ count-up.directive.ts    # números contando do zero
│  │  │  ├─ spotlight.directive.ts   # luz que segue o mouse nos cartões
│  │  │  └─ magnetic.directive.ts    # botão magnético
│  │  ├─ content/                    # todo o texto do site
│  │  ├─ sections/
│  │  │  ├─ nav/  hero/  bands/  about/  experience/  projects/  stack/  contact/
│  │  ├─ shared/
│  │  │  ├─ aurora-canvas/  cursor-ring/  scroll-progress/
│  │  │  ├─ pipeline-diagram/  orbit-diagram/  modules-diagram/
│  │  ├─ app.component.ts
│  │  └─ app.routes.ts
│  ├─ styles/
│  │  ├─ tokens.css      # docs/DESIGN.md §1, os dois temas
│  │  ├─ base.css
│  │  └─ motion.css      # keyframes e regras de reduced-motion
│  └─ index.html
├─ shared/
│  └─ contact.schema.ts  # schema zod usado no front e na função
├─ vercel.json
└─ angular.json
```

Regras:

- Prerender via `@angular/ssr`, `outputMode: "static"`.
- Código de navegador só dentro de `afterNextRender` ou com `isPlatformBrowser`.
- Os diagramas SVG são templates Angular, com nós e ligações vindos dos dados.
- Um único laço de `requestAnimationFrame` na página (aurora, faixas, cursor), pausado quando a área sai da tela.

## 5. Modelo de conteúdo

Todo o texto vem de `src/app/content/`.
Campos de texto usam `LocalizedText = { pt: string; en: string }`: o inglês é obrigatório e a página `/en` lê o `en`.

## 6. Formulário de contato

O formulário chama `POST /api/contact`. A função valida os dados, confere Turnstile e limite por IP,
e manda um único e-mail para o Felipe pela Resend. Sem resposta automática ao visitante
(um formulário que envia e-mail para qualquer endereço digitado vira ferramenta de spam).

**Campos**

| Campo            | Regra                                    | Obrigatório |
| ---------------- | ---------------------------------------- | ----------- |
| `name`           | 2 a 80 caracteres                        | sim         |
| `email`          | e-mail válido, até 254 caracteres        | sim         |
| `company`        | até 80 caracteres                        | não         |
| `message`        | 10 a 2.000 caracteres                    | sim         |
| `website`        | honeypot escondido; precisa chegar vazio | —           |
| `turnstileToken` | token do widget Turnstile                | sim         |

**Respostas**

| Status | Quando                                   | Corpo                                                      |
| ------ | ---------------------------------------- | ---------------------------------------------------------- |
| 202    | E-mail aceito pela Resend                | `{ "ok": true }`                                           |
| 400    | Validação falhou                         | `{ "ok": false, "errors": { "email": "invalid" } }`        |
| 403    | Turnstile inválido                       | `{ "ok": false, "error": "captcha" }`                      |
| 429    | Mais de 3 envios em 10 min pelo mesmo IP | `{ "ok": false, "error": "rate_limited" }` + `Retry-After` |
| 502    | Resend recusou ou não respondeu          | `{ "ok": false, "error": "send_failed" }`                  |

Honeypot preenchido: responde 202 sem enviar nada.

**Processamento, em ordem**

1. Aceitar só `POST` com `Content-Type: application/json` e corpo de até 10 KB.
2. Validar com `zod` (schema em `shared/contact.schema.ts`, usado também no front).
3. Conferir o honeypot.
4. Validar o token no `siteverify` do Turnstile, com o IP do visitante.
5. Limite por IP com `@upstash/ratelimit` (janela deslizante, 3 em 10 minutos).
6. Enviar pela Resend: `from` = `CONTACT_FROM`, `to` = `CONTACT_TO`, `replyTo` = e-mail do visitante,
   assunto `[Portfólio] Nome — Empresa`, corpo em texto puro com os campos escapados.
7. Logar só o status e o id da Resend, nunca a mensagem nem o e-mail do visitante.

**Estados no front**

- Enviando: botão desabilitado, texto "Enviando…".
- Sucesso: "Mensagem enviada. Respondo em até 2 dias úteis." Formulário limpo.
- Erro de validação: mensagem sob cada campo, foco no primeiro campo com erro.
- 429: "Muitas tentativas. Tente de novo em alguns minutos."
- Erro de envio ou de rede: "Não consegui enviar agora. Escreva direto para o e-mail ao lado." O texto digitado é mantido.

**Visual do formulário:** segue o Aurora. Campos em `--s1` com borda `--line`, foco em `--accent2`,
botão de envio no estilo do botão magnético (`.mag`). Ver `docs/DESIGN.md` §4.8.

## 7. Domínio, DNS e e-mail

Domínio `felipemagalhaes.dev`, registrado no Cloudflare Registrar, com o DNS no Cloudflare.
A Resend envia por `send.felipemagalhaes.dev`, então os MX de envio e de recebimento não conflitam.
Estado conferido em 2026-12-03:

| Nome                     | Tipo  | Valor                                              | Para quê                                       |
| ------------------------ | ----- | -------------------------------------------------- | ---------------------------------------------- |
| `@`                      | A     | `216.198.79.65` e `64.29.17.65` (painel da Vercel) | Vercel (proxy do Cloudflare desligado)         |
| `www`                    | CNAME | `<id>.vercel-dns-017.com` (painel da Vercel)       | Vercel; redireciona para sem www (308)         |
| `@`                      | MX    | `route1`, `route2` e `route3.mx.cloudflare.net`    | Email Routing: `contato@` chega ao Outlook     |
| `@`                      | TXT   | `v=spf1 include:_spf.mx.cloudflare.net ~all`       | SPF do encaminhamento                          |
| `cf2024-1._domainkey`    | TXT   | chave DKIM do Cloudflare                           | DKIM do encaminhamento                         |
| `send.send`              | CNAME | `send.forge.rmta.net` (painel da Resend)           | Retorno (bounces) e SPF dos envios da Resend   |
| `resend._domainkey.send` | TXT   | chave DKIM da Resend                               | DKIM dos envios (`d=send.felipemagalhaes.dev`) |
| `_dmarc`                 | TXT   | `v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s;`  | Rejeita e-mail que finge vir do domínio        |

Os valores exatos da Vercel e da Resend aparecem nos painéis e mandam sobre esta tabela.
O domínio cadastrado na Resend é `send.felipemagalhaes.dev`, o mesmo do `From`
(`contato@send.felipemagalhaes.dev`): a assinatura DKIM alinha no modo estrito, e o DMARC `p=reject` continua.
Cadastrar o domínio raiz na Resend quebraria esse alinhamento, e o `p=reject` derrubaria os envios.
O endereço público é `contato@` (Email Routing, catch-all desligado); o passo a passo está em
`docs/email-routing.md`.

## 8. SEO e compartilhamento

- `<title>`: "Felipe Magalhães · Back-end e Arquitetura de Software".
- `meta description` até 155 caracteres.
- Open Graph e Twitter Card; `og:image` = `/og-image.png` 1200×630, com o nome na tipografia
  do Aurora (Funnel Display + Fraunces itálico) sobre o campo de cor púrpura e verde-mar.
- `<meta name="theme-color">` com os dois valores: `#170A18` (escuro) e `#FBDAF7` (claro), por `media`.
- `<link rel="canonical">`, JSON-LD `Person` (nome, cargo, `sameAs` LinkedIn e GitHub, `knowsAbout`).
- `sitemap.xml`, `robots.txt`, favicon SVG + PNG 180×180.
- Duas páginas prerenderizadas, `/` (`pt-BR`) e `/en` (`en`), cada uma com `<html lang>`, `<title>`, descrição,
  Open Graph (`og:locale` e `og:locale:alternate`), JSON-LD e `og:image` no seu idioma (`og-image.png` e
  `og-image-en.png`).
- `<link rel="canonical">` aponta para a própria página (`/` e `/en`, sem barra no fim). Cada página lista três
  `<link rel="alternate" hreflang>`: `pt-BR` para `/`, `en` para `/en` e `x-default` para `/`.
- `sitemap.xml` lista `/` e `/en`, cada uma com os `xhtml:link` de alternativa (`pt-BR`, `en`, `x-default`).
- Não há redirecionamento por `Accept-Language`: `/` é sempre português. `/en/` responde 308 para `/en`
  (`"trailingSlash": false` no `vercel.json`). A troca de idioma é um link comum no menu (ADR 0007).

## 9. Requisitos não funcionais

| Área           | Requisito                                                                                     | Como verificar                                  |
| -------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------- |
| Performance    | LCP < 2,0 s, CLS < 0,05 em 4G simulado; JS inicial < 150 KB gzip                              | Lighthouse CI                                   |
| Performance    | Fonte do título pré-carregada, `font-display: swap`                                           | Lighthouse                                      |
| Performance    | Canvas da aurora em baixa resolução (160×100) escalado por CSS; laço pausado fora da tela     | DevTools Performance                            |
| Acessibilidade | WCAG 2.1 AA nos dois temas, teclado, foco visível, `aria-label` nos diagramas                 | axe no CI + teste manual                        |
| Acessibilidade | `prefers-reduced-motion` desliga todas as animações, inclusive SVG e canvas                   | Emulação no DevTools                            |
| Responsivo     | 360 px a 2560 px, sem rolagem horizontal                                                      | Playwright em 4 larguras                        |
| Segurança      | CSP, HSTS, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` no `vercel.json` | securityheaders.com nota A                      |
| Segurança      | Nenhum segredo no bundle                                                                      | busca por `re_` e `TURNSTILE_SECRET` no `dist/` |
| LGPD           | Sem cookies; fontes locais; texto curto sob o formulário sobre uso dos dados                  | DevTools                                        |
| Custo          | R$ 0/mês nos planos grátis                                                                    | painéis de uso                                  |

## 10. CI/CD e variáveis

Vercel faz deploy do GitHub: preview por PR, produção no merge da `main`.
GitHub Actions no PR: `npm ci` → lint + tipos → testes (componentes e `api/contact`) → build com prerender
→ Playwright (rolagem horizontal, formulário com API simulada, teclado nos diagramas, reduced motion) → Lighthouse CI e axe.

| Ambiente | URL                           | Envio de e-mail            |
| -------- | ----------------------------- | -------------------------- |
| Local    | `vercel dev`, chaves de teste | Desligado (202 sem enviar) |
| Preview  | URL do PR                     | Desligado (202 sem enviar) |
| Produção | domínio próprio               | Ligado                     |

| Variável                                              | Onde                                                   | Segredo      |
| ----------------------------------------------------- | ------------------------------------------------------ | ------------ |
| `RESEND_API_KEY`                                      | Função                                                 | sim          |
| `CONTACT_TO`                                          | Função                                                 | não          |
| `CONTACT_FROM`                                        | Função: `Portfólio <contato@send.felipemagalhaes.dev>` | não          |
| `TURNSTILE_SECRET_KEY`                                | Função                                                 | sim          |
| `UPSTASH_REDIS_REST_URL` / `UPSTASH_REDIS_REST_TOKEN` | Função                                                 | o token, sim |
| `EMAIL_ENABLED`                                       | Função: `true` só em produção                          | não          |
| `NG_APP_TURNSTILE_SITE_KEY`                           | Build do Angular (pública)                             | não          |

## 11. Fases

1. **1.1 Fundação** — domínio e DNS no Cloudflare, repositório, contas grátis. Portão: HTTPS no domínio.
2. **1.2 Site** — Angular + SSG, todas as seções e animações do Aurora, SEO, analytics, CV. Portão: Lighthouse ≥ 95 e paridade visual com `reference/aurora.html`.
3. **1.3 Contato** — função + zod, Resend + DKIM, Turnstile, limite por IP, Email Routing. Portão: todos os critérios de aceite.
4. **2 Inglês** — `/en` prerenderizada junto com `/`, com `hreflang`, sitemap e imagem de compartilhamento por idioma (ADR 0007). Portão: os critérios de aceite do `/en`. Concluída em 2026-12-03.

O site pode ir ao ar no fim da 1.2, com o e-mail e o botão de copiar no lugar do formulário.

## 12. Critérios de aceite

- [ ] O domínio abre com HTTPS; `www` redireciona para sem www.
- [ ] O HTML de `/`, com JavaScript desligado, mostra todas as seções com texto.
- [ ] Paridade visual com `reference/aurora.html` em 390, 768, 1280 e 1440 px, nos dois temas.
- [ ] O botão de tema alterna escuro/claro; sem clique, segue o sistema; a escolha fica salva no navegador.
- [ ] Todas as animações do catálogo (`docs/DESIGN.md` §5) funcionam e somem com `prefers-reduced-motion`.
- [ ] Preview no LinkedIn e WhatsApp com título, descrição e `og-image`.
- [ ] Lighthouse no celular ≥ 95 nas quatro categorias.
- [ ] O HTML de `/en`, com JavaScript desligado, mostra todas as seções em inglês.
- [ ] `/en/` responde 308 para `/en`.
- [ ] Cada página tem `canonical` e `hreflang` (`pt-BR`, `en`, `x-default`) do seu idioma.
- [ ] Lighthouse no celular ≥ 95 nas quatro categorias também em `/en`.
- [ ] Nenhuma rolagem horizontal em 360, 768, 1280 e 1920 px.
- [ ] Experiência, diagramas e botões operáveis só com teclado.
- [ ] Mensagem válida chega ao Outlook em menos de 1 minuto, fora do spam; "Responder" vai ao visitante.
- [ ] 4º envio em 10 minutos pelo mesmo IP recebe 429.
- [ ] Honeypot preenchido ou Turnstile inválido não geram e-mail.
- [x] E-mail para `contato@felipemagalhaes.dev` chega ao Outlook.
- [ ] mail-tester.com ≥ 9/10 com SPF, DKIM e DMARC válidos.
- [ ] securityheaders.com nota A; nenhum cookie gravado.
- [ ] O link do CV baixa o PDF atualizado.
- [ ] README explica como rodar e publicar; ADRs em `docs/adr/`.
