# Cloudflare Email Routing: passo a passo

Objetivo: o e-mail mandado para `contato@felipemagalhaes.dev` chega no Outlook pessoal.
O Email Routing só **recebe e encaminha**. As respostas saem do Outlook pessoal; uma caixa que envia pelo
domínio (Zoho, Microsoft 365) fica para depois, se fizer falta.

Tempo: uns 10 minutos, mais a propagação do DNS (em geral menos de 5 minutos no Cloudflare).

## Antes de começar

Como o DNS está hoje (conferido em 2026-12-02 com `dig`):

| Nome     | Tipo | Valor                                             |
| -------- | ---- | ------------------------------------------------- |
| `@`      | TXT  | `v=spf1 -all`                                     |
| `_dmarc` | TXT  | `v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s;` |
| `@`      | MX   | nenhum                                            |

- O `v=spf1 -all` vai ser **trocado** (passo 4). Um domínio só pode ter um registro SPF; com dois, o SPF falha.
- O `_dmarc` **fica como está** por enquanto. Ele vale para e-mail que diz vir do seu domínio, não para o que
  você recebe, então não atrapalha o encaminhamento. Ele muda quando a Resend entrar (fase 1.3, SPEC §7).
- Não mexa nos registros `A` e `CNAME` da Vercel.

## 1. Abrir o Email Routing

1. Entre em `dash.cloudflare.com`.
2. Escolha o domínio `felipemagalhaes.dev`.
3. No menu lateral: **Email → Email Routing**.
4. Clique em **Get started** (ou **Enable Email Routing**; o nome do botão varia com a versão do painel).

## 2. Criar o endereço

1. **Custom address:** `contato` (fica `contato@felipemagalhaes.dev`).
2. **Action:** _Send to an email_.
3. **Destination:** o seu Outlook pessoal.
4. Clique em **Create and continue**.

## 3. Confirmar o destino

1. O Cloudflare manda um e-mail de verificação para o Outlook ("Verify email address").
2. Abra e clique no link. Olhe o lixo eletrônico se não aparecer em 2 minutos.
3. No painel, o destino passa a aparecer como **Verified** em _Destination addresses_.

## 4. Registros DNS

O painel mostra os registros que precisa criar. Clique em **Add records and enable** (ou equivalente).
Ele cria:

| Nome                  | Tipo | Valor                                        | Observação                      |
| --------------------- | ---- | -------------------------------------------- | ------------------------------- |
| `@`                   | MX   | `route1.mx.cloudflare.net`                   | prioridade definida pelo painel |
| `@`                   | MX   | `route2.mx.cloudflare.net`                   | idem                            |
| `@`                   | MX   | `route3.mx.cloudflare.net`                   | idem                            |
| `@`                   | TXT  | `v=spf1 include:_spf.mx.cloudflare.net ~all` | substitui o `v=spf1 -all`       |
| `cf2024-1._domainkey` | TXT  | chave DKIM do Cloudflare                     | só se o painel oferecer; aceite |

**SPF:** se o painel avisar de registro em conflito, deixe que ele apague o `v=spf1 -all`. Se não oferecer,
vá em **DNS → Records**, apague o TXT `v=spf1 -all` do `@` e volte ao Email Routing para terminar.
No fim, tem de sobrar **um** TXT começando com `v=spf1`.

Quando estiver tudo certo, a página do Email Routing mostra o status **Enabled** e os registros como
_Configured_ (ou _Locked_).

## 5. Ajustes

- **Catch-all** (_Routing rules → Catch-all address_): deixe **desligado**. Ligado, tudo que for mandado para
  qualquer endereço `@felipemagalhaes.dev` chega no Outlook, e isso é quase só spam.
- O formulário não depende do Email Routing: a Resend envia por `send.felipemagalhaes.dev` direto para o Outlook.

## 6. Conferir o DNS

No terminal (ou peça para o Claude rodar):

```sh
dig +short MX felipemagalhaes.dev
# esperado: três linhas com route1/route2/route3.mx.cloudflare.net

dig +short TXT felipemagalhaes.dev
# esperado: "v=spf1 include:_spf.mx.cloudflare.net ~all" e mais nada com v=spf1

dig +short TXT _dmarc.felipemagalhaes.dev
# esperado: o mesmo de antes, sem mudança
```

## 7. Testar

1. Mande um e-mail para `contato@felipemagalhaes.dev` de **outra conta** (um Gmail, por exemplo).
   Mandar do próprio Outlook de destino não serve de teste: o Outlook pode esconder a mensagem.
2. Deve chegar em menos de 1 minuto. Se cair no lixo eletrônico, marque como **não é lixo**.
3. No painel, **Email Routing → Overview** (ou _Activity log_) mostra a mensagem como _Forwarded_.
4. Teste também um endereço que não existe (`teste@felipemagalhaes.dev`): com o catch-all desligado, o
   remetente recebe uma devolução e nada chega no Outlook.

## 8. Depois que funcionar

- O e-mail público do site passa a ser `contato@felipemagalhaes.dev` (`src/app/content/profile.ts`, que alimenta
  a seção Contato e o JSON-LD), e a tabela de DNS da SPEC §7 passa a mostrar os registros no ar.

## Se der errado

| Sintoma                                  | Causa provável                           | O que fazer                                      |
| ---------------------------------------- | ---------------------------------------- | ------------------------------------------------ |
| Não chega nada e o log está vazio        | MX ainda não propagou ou não foi criado  | Rodar o `dig` do passo 6; esperar alguns minutos |
| Log mostra _Dropped_ ou _Rejected_       | Destino não verificado, ou SPF duplicado | Conferir o passo 3 e o passo 4                   |
| Chega no lixo eletrônico                 | Primeiras mensagens encaminhadas         | Marcar como não é lixo; adicionar o remetente    |
| Painel diz que os registros não conferem | Sobrou o `v=spf1 -all` ou um MX antigo   | Apagar o registro em conflito em DNS → Records   |

**Desfazer:** _Email Routing → Settings → Disable Email Routing_, apagar os MX e voltar o TXT do `@` para
`v=spf1 -all`.
