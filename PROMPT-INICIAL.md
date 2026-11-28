Cole esta mensagem no Claude Code local, na pasta do projeto, depois de copiar o conteúdo deste pacote para ela.

---

Vamos construir meu portfólio a partir do protótipo aprovado.

Leia primeiro, nesta ordem: `CLAUDE.md`, `docs/SPEC.md`, `docs/DESIGN.md`, `docs/content.seed.ts`
e `docs/OPEN-QUESTIONS.md`. Abra `reference/aurora.html` no navegador: ele é a referência visual
e de comportamento, e o resultado precisa ficar igual a ele.

Comece pela fase 1.2 da spec (o site), sem o formulário de contato:

1. Crie o projeto Angular (última versão estável, standalone, signals) com `@angular/ssr` e prerender estático.
2. Monte os tokens de cor dos dois temas e as fontes via `@fontsource`.
3. Implemente as seções na ordem do `DESIGN.md` §4, uma por vez, com o texto vindo de `src/app/content/`.
4. Implemente o catálogo de animações do `DESIGN.md` §5, respeitando `prefers-reduced-motion`.
5. Ao terminar cada seção, compare com `reference/aurora.html` em 390, 768, 1280 e 1440 px, nos dois temas.

Antes de codar, me mostre um plano curto com a estrutura de pastas e os componentes.
Se algum ponto de `OPEN-QUESTIONS.md` bloquear o trabalho, pergunte em vez de decidir sozinho.
