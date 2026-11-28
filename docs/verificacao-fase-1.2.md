# Verificação da fase 1.2 — o site

**Data:** 2026-11-26 · **Branch:** `feat/fase-1.2-site` · **Ambiente:** Linux, Node 24.19, Chromium do Playwright
(HeadlessChrome 159), Lighthouse 13.6.0, `@axe-core/playwright` 4.14.0.

Para repetir: `npm test && npm run build && npm run typecheck:e2e && npm run e2e`, depois `npm run parity` e
`npm run lighthouse` (comandos no `README.md`).

## Critérios de aceite (SPEC §12)

| Critério                                                                   | Situação                                                           | Evidência                                                                                   |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------- |
| Domínio com HTTPS; `www` redireciona                                       | fase 1.1                                                           | depende do domínio (`OPEN-QUESTIONS.md` #1)                                                 |
| HTML de `/` sem JavaScript mostra todas as seções                          | ok                                                                 | `e2e/no-js.spec.ts`                                                                         |
| Paridade visual em 390/768/1280/1440 × dois temas                          | ok, três diferenças explicadas                                     | [Paridade](#paridade-com-o-protótipo)                                                       |
| Tema: alterna, segue o sistema, guarda a escolha                           | ok                                                                 | `e2e/theme.spec.ts`                                                                         |
| Animações do catálogo funcionam e somem com reduced motion                 | ok                                                                 | `e2e/reduced-motion.spec.ts`, specs de cada seção, [inspeção com movimento](#com-movimento) |
| Preview no LinkedIn e WhatsApp                                             | tags ok; o preview real só com o site publicado                    | `e2e/seo.spec.ts`, `og-image.png` 1200×630                                                  |
| Lighthouse no celular ≥ 95 nas quatro categorias                           | ok: 99 · 96 · 100 · 100                                            | [Lighthouse](#lighthouse-no-celular)                                                        |
| Sem rolagem horizontal                                                     | ok em 360, 390, 768, 1280, 1440, 1920 e 2560 px                    | `e2e/layout.spec.ts`                                                                        |
| Experiência, diagramas e botões só com teclado                             | ok                                                                 | `e2e/keyboard.spec.ts`, `e2e/experience.spec.ts`                                            |
| E-mail do formulário, 429, honeypot, Turnstile, Email Routing, mail-tester | fase 1.3                                                           | —                                                                                           |
| securityheaders.com nota A; nenhum cookie                                  | cabeçalhos e "nenhum cookie" ok aqui; a nota sai do site publicado | `vercel.json`, `e2e/vercel.spec.ts`                                                         |
| O link do CV baixa o PDF                                                   | falta o PDF (`OPEN-QUESTIONS.md` #6)                               | `e2e/contact.spec.ts` pula o teste até o arquivo chegar                                     |
| README e ADRs                                                              | ok                                                                 | `README.md`, `docs/adr/0001` a `0005`                                                       |

## Testes

- Unitários: 31 arquivos, 151 testes.
- e2e: 66 passam e 1 fica pulado (o download do CV).
- Cada spec novo da fase foi conferido com uma quebra de propósito, depois desfeita:

| Quebra                                                | O que reprovou                                      |
| ----------------------------------------------------- | --------------------------------------------------- |
| Tirar o `animation:none` do reduced motion            | "animações ao carregar" e "depois de rolar"         |
| Tirar o reduced motion do reveal e do Sobre           | ".pre/.dim ao carregar" e "depois de rolar"         |
| Tirar o reduced motion do laço de quadros e da aurora | "requestAnimationFrame em 1 s parado" (62 chamadas) |
| Tirar o contorno de `:focus-visible`                  | o contorno da 1ª parada de Tab, nos dois temas      |
| `tabindex="-1"` no botão de tema                      | a 7ª parada de Tab                                  |
| Tirar o `role="img"` da órbita                        | "os três diagramas são imagens"                     |
| O botão de tema gravar um cookie                      | "a página não grava cookie"                         |

## Lighthouse no celular

Perfil padrão do Lighthouse: tela de 412×823, 4G lenta simulada (150 ms de RTT, 1,6 Mbps) e CPU 4x mais lenta.
O `serve-dist` entrega o build com os cabeçalhos do `vercel.json` e com brotli, como a Vercel. Vale a mediana de
3 execuções, como no Lighthouse CI.

| Execução    | Desempenho | Acessibilidade | Boas práticas | SEO     | Navegação por agentes¹ |
| ----------- | ---------- | -------------- | ------------- | ------- | ---------------------- |
| 1           | 97         | 96             | 100           | 100     | 100                    |
| 2           | 99         | 96             | 100           | 100     | 100                    |
| 3           | 100        | 96             | 100           | 100     | 100                    |
| **Mediana** | **99**     | **96**         | **100**       | **100** | 100                    |

¹ Categoria nova do Lighthouse 13 ("Agentic Browsing"), fora do critério; o script mostra só como informação.

Execução mediana: FCP 0,8 s · LCP 1,7 s · TBT 80 ms · CLS 0,021 · Speed Index 1,0 s.

O que custou ponto:

- **Desempenho:** LCP e TBT, os dois com nota 0,99. O elemento do LCP é a textura granulada do hero
  (`div.grain`, decorativa), que cobre a primeira tela.
- **Acessibilidade:** `color-contrast`, só nas palavras da frase do Sobre que ainda não acenderam (opacidade .14,
  1,33:1 no tema claro). O Lighthouse não rola a página, e essas palavras acendem com a rolagem, como no protótipo.
  Todas estão acesas quando o fim da frase chega a 58% da altura da tela, e com reduced motion nunca se apagam.
  Depois de rolar, o axe não acha violação. Se for preciso zerar esse achado, o ajuste é subir a opacidade das
  palavras apagadas até 3:1 (o mínimo para texto grande), e o efeito fica mais discreto que o do protótipo.

Sem compressão, o desempenho dava 87 (LCP 3,9 s), porque o HTML de 89 KiB e o JavaScript de 259 KiB contavam
inteiros na 4G simulada. A Vercel comprime, então o `serve-dist` passou a comprimir também, em brotli nível 5,
o nível de compressão na hora. Os relatórios completos ficam em `test-results/lighthouse/` (fora do git).

## Acessibilidade (axe)

Regras WCAG 2.0 e 2.1, níveis A e AA, a 1280 px, nos dois temas, depois de rolar a página inteira: nenhuma
violação. Três problemas encontrados nesta verificação, todos herdados do protótipo, foram corrigidos:

- **Nome do logo:** passou de "Início" para "FM, Início". Quem navega por voz diz o que vê ("FM"), então o nome
  precisa conter o texto visível (WCAG 2.5.3).
- **Nome do selo giratório:** pelo mesmo motivo, passou de "Rolar para a seção Sobre" para "role a página ·
  conheça o trabalho · ir para a seção Sobre".
- **Texto miúdo no diagrama do cartão orquídea** (rótulos dos módulos, "pago ✓" e legenda): de 80% para 100%
  de `--deep`. O contraste sobe de 3,79:1 para 4,86:1. Nos outros cartões, o texto a 80% já passava.

## Teclado

O Tab passa por 21 paradas, na ordem da página: logo, os cinco links do menu, tema, selo, as duas empresas, os
seis links dos projetos e os cinco links do contato (copiar e-mail, LinkedIn, GitHub, currículo, voltar ao topo).
Em todas, nos dois temas, o foco é um contorno sólido de 2 px na cor `--accent2`. Depois da última, o foco sai
da página. Enter e Espaço abrem e fecham a empresa. Os três diagramas têm `role="img"` e `aria-label`, e nada
neles recebe foco.

## Reduced motion

Ao carregar e depois de rolar a página toda: nenhuma animação, nem CSS nem Web Animations; nenhum elemento
esperando a revelação (`.pre`) nem palavra apagada (`.dim`); menos de 5 chamadas de `requestAnimationFrame` em
1 s parado. Com movimento, o mesmo teste conta mais de 10 (cerca de 60 numa máquina livre).

## Paridade com o protótipo

`npm run parity`, com reduced motion, compara pixel a pixel cada seção. Quando há dois números, o primeiro é o
tema escuro e o segundo o claro.

| Seção                                 | 390 px       | 768 px       | 1280 px      | 1440 px      |
| ------------------------------------- | ------------ | ------------ | ------------ | ------------ |
| Menu, hero, Sobre, Experiência, Stack | 0,00%        | 0,00%        | 0,00%        | 0,00%        |
| Projetos                              | 0,04%        | 0,02%        | 0,02%        | 0,01%        |
| Faixas                                | 4,35 / 4,41% | 4,32%        | 4,52 / 4,63% | 3,95 / 4,02% |
| Contato                               | 2,73 / 2,62% | 1,94 / 1,86% | 7,05 / 6,82% | 6,23 / 6,03% |

- **Projetos:** é a correção de contraste do diagrama do cartão orquídea (acima).
- **Faixas:** a segunda trilha começa em outro ponto. O protótipo mede a trilha antes de a fonte web chegar;
  com o mesmo ponto de partida, nenhum pixel difere.
- **Contato:** o link do currículo, que o Felipe pediu e o protótipo não tem. A seção ganha uma linha, e o que
  vem abaixo desce.

### Com movimento

Inspeção visual a 1440 px no tema escuro e a 390 px no claro: protótipo e build lado a lado, em nove posições
de rolagem, depois de 1,6 s de animação em cada uma. Layout, revelações e palavras acesas são iguais. As
diferenças dependem só do tempo (posição das faixas, ângulo da órbita, fase da aurora), além do link do
currículo. A 390 px, por causa desse link, o nome grande do rodapé começa a aparecer 74 px mais abaixo; no fim
da página, fica igual ao protótipo.

## Pendências

- PDF do CV em `public/cv-felipe-magalhaes.pdf` (`OPEN-QUESTIONS.md` #6). O link já existe.
- Domínio (#1): HTTPS, redirecionamento do `www`, canonical definitivo, nota no securityheaders.com e preview real
  no LinkedIn e no WhatsApp.
- Selo "Aberto a conversas" (#3): mantido; as alternativas de texto foram mostradas na entrega do hero.
- Analytics (#8): ligar o Web Analytics no painel da Vercel.
- Desligar a Vercel Toolbar nos previews, porque o CSP a bloqueia (ADR 0005).
- CI e lint (SPEC §10), quando o repositório existir.
- Fase 1.3: o formulário de contato.
