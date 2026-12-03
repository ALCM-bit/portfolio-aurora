import { profile } from './profile';
import { t } from './types';

/* Seção Contato e rodapé, com o formulário da fase 1.3 (SPEC §6). */

export const contact = {
  eyebrow: t('Contato'),
  title: [
    { text: t('Vamos construir') },
    { text: t('algo '), lineBreakBefore: true },
    { text: t('sólido?'), emphasis: true },
  ],
  /** Links ao lado do e-mail, na ordem da página; abrem em outra aba. */
  links: [
    { label: 'LinkedIn', href: profile.links.linkedin },
    { label: 'GitHub', href: profile.links.github },
  ],
  /** Título da coluna ao lado do formulário: e-mail, copiar e links. */
  direct: t('Ou direto'),
  /** `short` é o texto visível da pílula; `idle` é o nome acessível dela. */
  copyButton: {
    idle: t('copiar e-mail'),
    short: t('copiar'),
    done: t('copiado!'),
    fallback: t('selecionado'),
  },
  /** Link para baixar o PDF de profile.links.cv. */
  cv: { label: t('Currículo (PDF)') },
  form: {
    fields: {
      name: t('Nome'),
      email: t('E-mail'),
      company: t('Empresa'),
      message: t('Mensagem'),
    },
    optional: t('(opcional)'),
    /** Rótulo do honeypot, que fica fora da tela e escondido dos leitores de tela. */
    honeypot: t('Deixe em branco'),
    submit: t('Enviar mensagem'),
    sending: t('Enviando…'),
    success: t('Mensagem enviada. Respondo em até 2 dias úteis.'),
    rateLimited: t('Muitas tentativas. Tente de novo em alguns minutos.'),
    failed: t('Não consegui enviar agora. Escreva direto para o e-mail ao lado.'),
    privacy: t('Uso seus dados só para responder esta mensagem. Nada é guardado.'),
    /** Mensagem sob o campo, por campo e por chave de erro do schema (shared/contact.schema.ts). */
    errors: {
      name: {
        required: t('Escreva seu nome.'),
        too_short: t('Escreva pelo menos 2 caracteres.'),
        too_long: t('Use até 80 caracteres.'),
        invalid: t('Use uma linha só, sem símbolos de controle.'),
      },
      email: {
        required: t('Escreva seu e-mail.'),
        too_short: t('Confira o e-mail.'),
        too_long: t('Use até 254 caracteres.'),
        invalid: t('Confira o e-mail.'),
      },
      company: {
        required: t('Use até 80 caracteres.'),
        too_short: t('Use até 80 caracteres.'),
        too_long: t('Use até 80 caracteres.'),
        invalid: t('Use uma linha só, sem símbolos de controle.'),
      },
      message: {
        required: t('Escreva sua mensagem.'),
        too_short: t('Escreva pelo menos 10 caracteres.'),
        too_long: t('Use até 2000 caracteres.'),
        invalid: t('Tire os símbolos de controle.'),
      },
    },
  },
  footer: {
    copyright: t('© 2026 Felipe Augusto Lopes de Carvalho Magalhães'),
    backToTop: t('voltar ao topo ↑'),
  },
};
