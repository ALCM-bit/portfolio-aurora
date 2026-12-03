# Design — tema Aurora

Referência viva: `reference/aurora.html`. Este documento explica o que está lá para que a versão
em Angular saia igual. Quando este texto e o HTML divergirem, o HTML manda.

## 1. Cores

### Paleta (igual nos dois temas)

| Nome                                | Hex       | Token       |
| ----------------------------------- | --------- | ----------- |
| Rosa pastel                         | `#FBDAF7` | `--rose`    |
| Verde-celadon                       | `#9DDDA2` | `--celadon` |
| Orquídea                            | `#D077AF` | `--orchid`  |
| Verde-mar                           | `#138D64` | `--sea`     |
| Púrpura                             | `#723073` | `--purple`  |
| Derivada: texto sobre blocos claros | `#200B21` | `--deep`    |

### Tokens por tema

O tema escuro é o padrão. O claro entra com `prefers-color-scheme: light` (sem `data-theme`)
ou com `data-theme="light"`. `data-theme="dark"` força o escuro.

| Token               | Escuro                | Claro                 | Uso                                     |
| ------------------- | --------------------- | --------------------- | --------------------------------------- |
| `--bg`              | `#170A18`             | `#FBDAF7`             | fundo da página                         |
| `--s1`              | `#26122A`             | `#FFF0FD`             | cartões                                 |
| `--s2`              | `#2F1933`             | `#F4C9EF`             | cartão do relógio                       |
| `--line`            | `#4B2550`             | `#E2B1DC`             | bordas, divisórias                      |
| `--ink`             | `#FBDAF7`             | `#200B21`             | texto principal                         |
| `--ink2`            | `#D3ACCF`             | `#5C385D`             | texto secundário                        |
| `--mute`            | `#A983A7`             | `#7A5279`             | texto terciário                         |
| `--accent`          | `#D077AF`             | `#723073`             | itálicos de destaque nos títulos        |
| `--accent2`         | `#9DDDA2`             | `#0E6B4C`             | rótulos pequenos, foco                  |
| `--live`            | `#9DDDA2`             | `#138D64`             | ponto "aberto a conversas"              |
| `--n1` / `--n2`     | `#FBDAF7` / `#9DDDA2` | `#723073` / `#138D64` | brilho que passa no "Magalhães"         |
| `--lvl`             | `#723073`             | `#D077AF`             | barras de nível (back-end, arquitetura) |
| `--lvl2`            | `#0E6B4C`             | `#9DDDA2`             | barras de nível (front-end)             |
| `--orb1` / `--orb2` | `#723073` / `#138D64` | `#D077AF` / `#F4C9EF` | brilho do fundo do contato              |

### Cor fixa por bloco (não muda com o tema)

| Bloco                       | Fundo       | Texto (`--on`)                     |
| --------------------------- | ----------- | ---------------------------------- |
| Faixa de tecnologias 1      | `--sea`     | branco                             |
| Cartão "Agora" (MXM)        | `--purple`  | branco, rótulos em `--rose`        |
| Cartão "Como eu trabalho"   | `--celadon` | `--deep`                           |
| Projeto ProcessaVideo       | `--purple`  | branco                             |
| Projeto SlimeGoals          | `--celadon` | `--deep`                           |
| Projeto Controle de pedidos | `--orchid`  | `--deep`; módulo aceso em `--rose` |

Regras de contraste: verde-mar puro só em áreas grandes (faixa). Para texto pequeno use `#0E6B4C`.
`#B7004B`/vinho não fazem parte deste tema.

## 2. Tipografia

| Papel               | Fonte            | Pesos         | Onde                                        |
| ------------------- | ---------------- | ------------- | ------------------------------------------- |
| Display             | Funnel Display   | 600, 700, 800 | nome, títulos, números, empresas            |
| Texto               | Funnel Sans      | 400, 500, 600 | parágrafos, menu                            |
| Itálico de destaque | Fraunces itálico | 300, 400      | "Magalhães", palavras em `<em>` nos títulos |
| Utilitária          | Martian Mono     | 400, 500      | rótulos, datas, chips, relógio              |

Escala usada no protótipo:

| Elemento                      | Tamanho                                             | Linha | Peso                |
| ----------------------------- | --------------------------------------------------- | ----- | ------------------- |
| Nome no hero                  | `clamp(3.2rem, 19.5cqi, 13.5rem)` (container query) | .88   | 800                 |
| Título de seção (`.sec h2`)   | `clamp(2.3rem, 6.4vw, 5.2rem)`                      | .95   | 800                 |
| Frase do "Sobre" (`.say`)     | `clamp(1.6rem, 4.1vw, 3.3rem)`                      | 1.14  | 600                 |
| Nome da empresa (Experiência) | `clamp(2rem, 6.2vw, 4.8rem)`                        | .95   | 800                 |
| Título de projeto             | `clamp(2.4rem, 5.4vw, 4.6rem)`                      | .96   | 800                 |
| Números (bento)               | `clamp(3rem, 6.2vw, 5.2rem)`                        | .86   | 800, `tabular-nums` |
| Título do contato             | `clamp(2.6rem, 9.4cqi, 8rem)`                       | .92   | 800                 |
| Texto                         | 1.0625rem                                           | 1.6   | 400                 |
| Rótulo (`.eyebrow`)           | .6875rem, `letter-spacing .14em`, maiúsculas        | —     | Martian Mono        |

`letter-spacing` dos títulos fica em `-.005em`. Valores mais negativos fazem letras da Funnel Display
se tocarem ("li", "rt"), já testado.

## 3. Layout geral

- Largura máxima `1240px`, gutter lateral `max(20px, env(safe-area-inset-*))`.
- Raio grande: cartões 28px, projetos 36px (28px no celular), pílulas 99px.
- Uma página, nesta ordem: menu flutuante → hero → faixas → Sobre (bento) → Experiência → Projetos (deck) → Stack → Contato.
- Breakpoints usados: 560, 720, 900, 980 px.

## 4. Seções

### 4.1 Menu

Pílula fixa no topo, centralizada, fundo `--s1` translúcido com `backdrop-filter: blur(16px)`.
Itens: logo "FM" (círculo púrpura), Sobre, Experiência, Projetos, Stack, Contato (pílula invertida),
link de idioma, botão de tema (ícone meio círculo, gira 180° no hover). Abaixo de 720 px ficam só logo, Projetos,
Contato, idioma e tema.
O link de idioma (divergência do protótipo, ADR 0007) vem antes do botão de tema: ícone de globo (15 px) e o código
em `--mono` 11 px, com o hover dos itens do menu. Uma divisória vertical (1 × 20 px, `--ink2` a 35%, decorativa)
separa a navegação do grupo idioma + tema. Em `/` mostra `EN` e leva a `/en` (`aria-label` "EN, View in English");
em `/en` mostra `PT` e leva a `/` ("PT, Ver em português"). É um link comum: carrega a outra página, sem navegação SPA.
O item da seção visível fica destacado (scroll spy).

### 4.2 Hero

- Fundo: canvas "aurora" (§5) + textura de ruído SVG por cima, com máscara que some embaixo.
- Selo "Aberto a conversas · São Paulo" com ponto pulsando.
- Nome em duas linhas: "Felipe" em Funnel Display 800; "Magalhães" em Fraunces itálico, recuado à direita,
  com brilho em gradiente `--n1 → --n2` passando.
- Rodapé do hero em 3 colunas: frase "Back-end e arquitetura de software. Construo [rotativo]",
  lista Agora / Pós / Foco, e selo circular giratório "role a página · conheça o trabalho" com seta.
  Abaixo de 900 px vira uma coluna e o selo some.

### 4.3 Faixas

Duas faixas de texto que correm em sentidos opostos, levemente inclinadas (−2° e +1.6°).
A de cima é sólida em `--sea`; a de baixo é texto vazado (`-webkit-text-stroke`) com bolinhas orquídea.
São decorativas (`aria-hidden`).

### 4.4 Sobre (bento)

Frase grande que acende palavra por palavra. Depois uma grade de 12 colunas:

- "Agora" (5 col × 2 linhas, púrpura) com anéis pulsando no canto;
- Incidentes urgentes (4), SLA (3), Relógio de São Paulo (3), Processos por mês (4);
- Formação (7) com linha do tempo horizontal que se desenha; vira vertical abaixo de 560 px;
- Como eu trabalho (5, celadon) com 4 princípios e seta que gira no hover.
  Abaixo de 980 px: "Agora", Formação e Como eu trabalho ocupam a linha inteira; números em 2 colunas.
  Abaixo de 560 px: tudo em uma coluna.

### 4.5 Experiência

Acordeão. Cada empresa é uma linha grande: datas | nome da empresa | cargo | botão +/−.
MXM começa aberta. Aberto: 3 cartões com as entregas. Hover numa linha fechada: fundo púrpura sobe de baixo
e o nome desliza 14 px. Abaixo de 900 px a linha vira bloco empilhado.

### 4.6 Projetos (deck)

Três cartões grandes, cada um com texto à esquerda e um diagrama animado à direita.
Em telas ≥ 901 px de largura **e** ≥ 740 px de altura, os cartões são `position: sticky` e se empilham:
o de trás encolhe até 94% e escurece até 50% conforme o próximo chega. Em telas menores ficam um embaixo do outro.

- **ProcessaVideo** (púrpura): requisito → decisão (4 linhas), chips, links API / Lambda / Infra / Vídeo,
  diagrama de 7 etapas em serpentina.
- **SlimeGoals** (celadon): Core hexagonal no centro e 4 adaptadores orbitando.
- **Controle de pedidos** (orquídea): 4 módulos em grade + webhook Mercado Pago, acendendo em sequência.

### 4.7 Stack

Três cartões (Back-end, Arquitetura e nuvem, Front-end). Cada tecnologia é uma pílula com barra de fundo
proporcional ao nível: básico 34%, competente 67%, experiente 100%. Front-end usa `--lvl2`.

### 4.8 Contato

Fundo com um brilho radial grande (`--orb1`/`--orb2`) que respira. Título "Vamos construir algo _sólido?_".
Botão circular magnético "copiar e-mail", e-mail em texto selecionável, links LinkedIn e GitHub com sublinhado que cresce.
**No site real entra o formulário** (SPEC §6) entre o título e os links: duas colunas no desktop
(formulário à esquerda; e-mail, copiar, LinkedIn e GitHub à direita), uma coluna no celular.
Rodapé: nome completo em marca d'água gigante com gradiente que some, e a linha de rodapé.

## 5. Catálogo de animações

Todas usam `--ease: cubic-bezier(.16, 1, .3, 1)`. Com `prefers-reduced-motion: reduce`, nenhuma roda
(inclusive o canvas, as `@keyframes` dos diagramas e o laço de rAF) e a página aparece completa.

| #   | Animação               | Onde                       | Como (no protótipo)                                                                             | Implementação sugerida em Angular                                                             |
| --- | ---------------------- | -------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| 1   | Barra de progresso     | topo                       | `scaleX` = rolagem / altura                                                                     | `ScrollService` (signal) + binding de estilo                                                  |
| 2   | Anel do cursor         | página toda                | círculo `mix-blend-mode: difference` seguindo o mouse com atraso; cresce sobre links            | componente `cursor-ring`, só em `(hover:hover) and (pointer:fine)`                            |
| 3   | Menu desce             | carregamento               | `translateY(-140%) → 0`                                                                         | CSS `@keyframes`                                                                              |
| 4   | Campo de cor (aurora)  | hero                       | canvas 160×100, 4 gradientes radiais em movimento senoidal + 1 seguindo o mouse; cores por tema | componente `aurora-canvas`, lê o tema do `ThemeService`, pausa fora da tela                   |
| 5   | Nome sobe              | hero                       | cada linha sobe de `translateY(118%) rotate(4deg)`, 2ª com 140 ms de atraso                     | CSS                                                                                           |
| 6   | Brilho no "Magalhães"  | hero                       | gradiente `background-clip: text` andando em 7 s                                                | CSS                                                                                           |
| 7   | Frase rotativa         | hero                       | 4 finais trocando a cada ~2,7 s, rolando na vertical                                            | CSS; texto completo em `.sr-only`                                                             |
| 8   | Selo giratório         | hero                       | texto em `textPath` girando 16 s                                                                | CSS                                                                                           |
| 9   | Ponto pulsando         | selo e "Agora"             | `box-shadow` expandindo                                                                         | CSS                                                                                           |
| 10  | Faixas                 | após o hero                | `translate3d` contínuo, sentidos opostos; acelera com a velocidade da rolagem                   | `ScrollService` + rAF único                                                                   |
| 11  | Palavras acendem       | Sobre                      | cada palavra de 14% para 100% de opacidade conforme a rolagem                                   | diretiva que divide o texto em `<span>` só no navegador                                       |
| 12  | Entrada ao rolar       | cartões, títulos, projetos | `opacity 0 → 1`, `translateY(34px) → 0`, atraso escalonado                                      | `RevealDirective` com `IntersectionObserver`; só marca como oculto o que está abaixo da dobra |
| 13  | Título de seção sobe   | `.sec h2`                  | o texto sobe de dentro de uma máscara                                                           | mesma diretiva                                                                                |
| 14  | Números contam         | bento                      | do zero ao valor em 1,3 s, `ease-out` quártico; mantém "~", "–" e sufixos                       | `CountUpDirective`                                                                            |
| 15  | Luz no cartão          | cartões                    | gradiente radial segue o mouse dentro do cartão                                                 | `SpotlightDirective` (vars `--mx`, `--my`)                                                    |
| 16  | Anéis pulsando         | cartão "Agora"             | 3 círculos escalando e sumindo em sequência                                                     | CSS                                                                                           |
| 17  | Relógio                | bento                      | hora de São Paulo (`Intl`, `America/Sao_Paulo`), dois-pontos piscando                           | `setInterval` só no navegador                                                                 |
| 18  | Linha da formação      | bento                      | gradiente se desenha com `scaleX` (`scaleY` no celular)                                         | CSS acionado pela `RevealDirective`                                                           |
| 19  | Acordeão               | Experiência                | `grid-template-rows: 0fr → 1fr`; botão + vira − girando                                         | CSS + signal de aberto/fechado                                                                |
| 20  | Deck empilhado         | Projetos                   | cartão anterior `scale(1 − .06k)` e `brightness(1 − .5k)`                                       | `ScrollService`, só no breakpoint do sticky                                                   |
| 21  | Fluxo do ProcessaVideo | Projetos                   | traço percorre o caminho (6 s); cada nó acende ao ser alcançado                                 | SVG + CSS com `--d` por nó                                                                    |
| 22  | Órbita                 | SlimeGoals                 | anel tracejado gira 60 s; adaptadores orbitam 38 s sem girar o texto; Core "respira"            | CSS                                                                                           |
| 23  | Módulos acendem        | Controle de pedidos        | cada módulo acende em sequência a cada 6 s                                                      | CSS com `--d`                                                                                 |
| 24  | Barras de nível        | Stack                      | preenchem com `scaleX` escalonado                                                               | CSS acionado pela `RevealDirective`                                                           |
| 25  | Brilho que respira     | Contato                    | gradiente radial escala 1 → 1,06 em 9 s                                                         | CSS                                                                                           |
| 26  | Botão magnético        | Contato                    | segue o mouse em 32% do deslocamento                                                            | `MagneticDirective`                                                                           |
| 27  | Sublinhado que cresce  | links do contato           | `background-size: 0 → 100%`                                                                     | CSS                                                                                           |

## 6. Tema

- O botão alterna `data-theme` entre `dark` e `light` no `<html>`.
- Sem escolha, segue `prefers-color-scheme`.
- **Melhoria sobre o protótipo:** salvar a escolha em `localStorage` (com try/catch) e aplicar
  antes da primeira pintura com um script inline pequeno no `index.html`, para não piscar.
- O canvas da aurora redesenha ao trocar de tema e ao mudar o tema do sistema.
- `<meta name="theme-color">` acompanha o tema.

## 7. Acessibilidade

- Foco visível em `--accent2` em todos os elementos interativos.
- Diagramas com `role="img"` e `aria-label` descrevendo o fluxo.
- Faixas, anéis, canvas e cursor com `aria-hidden="true"`.
- Frase rotativa: o texto visível é `aria-hidden`; o completo fica em `.sr-only`.
- Acordeão com `aria-expanded` e `aria-controls`.
- Contraste conferido nos dois temas; não usar verde-mar puro em texto pequeno.
