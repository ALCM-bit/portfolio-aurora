# ADR 0002 — Formulário de contato em Vercel Function

**Status:** aceita · **Data:** 2026-11-06

## Contexto

O envio de e-mail exige uma chave secreta, que não pode ir para o navegador. O site é estático.

## Decisão

Uma única Vercel Function em TypeScript (`api/contact.ts`), com validação `zod` compartilhada com o front,
Cloudflare Turnstile + honeypot e limite de 3 envios em 10 minutos por IP (Upstash).

## Consequências

- Custo zero nos planos grátis e nada para manter rodando.
- A função não é em .NET (a Vercel não roda .NET). Uma API .NET separada fica para a fase 3.
- Sem resposta automática ao visitante, para o formulário não virar ferramenta de spam.
