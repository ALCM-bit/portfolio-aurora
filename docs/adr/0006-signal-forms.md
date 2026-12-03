# ADR 0006 — Formulário de contato com Signal Forms e zod/mini

**Status:** aceita · **Data:** 2026-12-02

## Contexto

O formulário de contato (SPEC §6) valida os mesmos campos no navegador e na função `api/contact.ts`.
O `CLAUDE.md` pede signals e um schema `zod` único em `shared/contact.schema.ts`, importado pelos dois lados.
O JS inicial tem de ficar abaixo de 150 KB gzip (SPEC §9), e o formulário está na página inicial.

## Decisão

O formulário usa **Signal Forms** (`@angular/forms/signals`, API pública desde o Angular 22): o modelo é um
signal, o schema entra direto com `validateStandardSchema`, e o `submit` cuida do estado de envio, do
clique duplo e de marcar os campos como tocados. Cada regra do schema devolve como mensagem uma chave
(`required`, `too_short`, `too_long`, `invalid`), que o front traduz pelo conteúdo e que a função devolve
no 400, para a mensagem aparecer sob o campo certo.

O schema usa **`zod/mini`**. Com o zod completo, o JS inicial passou de 75 KB para 173 KB gzip
(o zod sozinho tem cerca de 93 KB); com o `zod/mini`, o mesmo schema custa cerca de 5 KB, e o JS inicial
fica em 102 KB.

Os máximos contam unidades UTF-16 (`string.length`), como o `maxlength` do navegador e o contador da
mensagem. O `maxLength` do zod conta code points: 2000 emojis passariam e estourariam o limite de 10 KB
do corpo na função.

## Alternativas

- **Reactive Forms:** maduro, mas baseado em observables e sem integração com Standard Schema; exigiria
  um adaptador escrito à mão de zod para `ValidatorFn`.
- **Signals à mão, sem pacote de formulários:** JS um pouco menor, mas reimplementa "tocado", foco no
  primeiro erro e estado de envio.
- **zod completo com `@defer` (hidratação incremental):** tiraria o zod da carga inicial, mas acrescenta
  hidratação incremental ao projeto só por isso; o `zod/mini` resolve sem mudar a arquitetura.

## Consequências

- O schema é escrito na API funcional do `zod/mini` (`.check(...)`, `z.pipe`, `z._default`, `z.extend`).
- Uma regra nova no schema vale nos dois lados sem código de conversão; o front e a função não divergem.
- Signal Forms não aceita `[attr.maxlength]` em campos com `[formField]`: o atributo vem da regra
  `maxLength()` do próprio Signal Forms, com os mesmos limites do schema.
