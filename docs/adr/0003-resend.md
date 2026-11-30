# ADR 0003 — Resend para e-mail de saída

**Status:** aceita · **Data:** 2026-11-06

## Contexto

O formulário precisa entregar mensagens ao Outlook do autor sem cair no spam.

## Decisão

Resend, enviando de `contato@send.felipemagalhaes.dev` com SPF, DKIM e DMARC no domínio; `replyTo` = e-mail do visitante.
O e-mail de entrada (`felipe@felipemagalhaes.dev`) é encaminhado pelo Cloudflare Email Routing.

## Consequências

- Subdomínio de envio evita conflito de MX entre envio e recebimento.
- O plano grátis tem limites diários e mensais; confira os valores atuais antes do lançamento.
