import { profile } from './profile';
import { t } from './types';

/* Seção Contato e rodapé, com o formulário da fase 1.3 (SPEC §6). */

export const contact = {
  eyebrow: t('Contato', 'Contact'),
  title: [
    { text: t('Vamos construir', "Let's build") },
    { text: t('algo ', 'something '), lineBreakBefore: true },
    { text: t('sólido?', 'solid?'), emphasis: true },
  ],
  /** Links ao lado do e-mail, na ordem da página; abrem em outra aba. */
  links: [
    { label: 'LinkedIn', href: profile.links.linkedin },
    { label: 'GitHub', href: profile.links.github },
  ],
  /** Título da coluna ao lado do formulário: e-mail, copiar e links. */
  direct: t('Ou direto', 'Or directly'),
  /** `short` é o texto visível da pílula; `idle` é o nome acessível dela. */
  copyButton: {
    idle: t('copiar e-mail', 'copy email'),
    short: t('copiar', 'copy'),
    done: t('copiado!', 'copied!'),
    fallback: t('selecionado', 'selected'),
  },
  /** Link para baixar o PDF de profile.links.cv. O PDF só existe em português; o rótulo em inglês avisa. */
  cv: { label: t('Currículo (PDF)', 'Résumé (PDF, in Portuguese)') },
  form: {
    fields: {
      name: t('Nome', 'Name'),
      email: t('E-mail', 'Email'),
      company: t('Empresa', 'Company'),
      message: t('Mensagem', 'Message'),
    },
    optional: t('(opcional)', '(optional)'),
    /** Rótulo do honeypot, que fica fora da tela e escondido dos leitores de tela. */
    honeypot: t('Deixe em branco', 'Leave this blank'),
    submit: t('Enviar mensagem', 'Send message'),
    sending: t('Enviando…', 'Sending…'),
    success: t(
      'Mensagem enviada. Respondo em até 2 dias úteis.',
      "Message sent. I'll reply within 2 business days.",
    ),
    rateLimited: t(
      'Muitas tentativas. Tente de novo em alguns minutos.',
      'Too many attempts. Please try again in a few minutes.',
    ),
    failed: t(
      'Não consegui enviar agora. Escreva direto para o e-mail ao lado.',
      "Couldn't send it right now. Write directly to the email address next to the form.",
    ),
    privacy: t(
      'Uso seus dados só para responder esta mensagem. Nada é guardado.',
      'I use your data only to reply to this message. Nothing is stored.',
    ),
    /** Mensagem sob o campo, por campo e por chave de erro do schema (shared/contact.schema.ts). */
    errors: {
      name: {
        required: t('Escreva seu nome.', 'Enter your name.'),
        too_short: t('Escreva pelo menos 2 caracteres.', 'Enter at least 2 characters.'),
        too_long: t('Use até 80 caracteres.', 'Use up to 80 characters.'),
        invalid: t(
          'Use uma linha só, sem símbolos de controle.',
          'Use a single line, with no control characters.',
        ),
      },
      email: {
        required: t('Escreva seu e-mail.', 'Enter your email.'),
        too_short: t('Confira o e-mail.', 'Check the email address.'),
        too_long: t('Use até 254 caracteres.', 'Use up to 254 characters.'),
        invalid: t('Confira o e-mail.', 'Check the email address.'),
      },
      company: {
        required: t('Use até 80 caracteres.', 'Use up to 80 characters.'),
        too_short: t('Use até 80 caracteres.', 'Use up to 80 characters.'),
        too_long: t('Use até 80 caracteres.', 'Use up to 80 characters.'),
        invalid: t(
          'Use uma linha só, sem símbolos de controle.',
          'Use a single line, with no control characters.',
        ),
      },
      message: {
        required: t('Escreva sua mensagem.', 'Enter your message.'),
        too_short: t('Escreva pelo menos 10 caracteres.', 'Enter at least 10 characters.'),
        too_long: t('Use até 2000 caracteres.', 'Use up to 2000 characters.'),
        invalid: t('Tire os símbolos de controle.', 'Remove the control characters.'),
      },
    },
  },
  footer: {
    copyright: t(
      '© 2026 Felipe Augusto Lopes de Carvalho Magalhães',
      '© 2026 Felipe Augusto Lopes de Carvalho Magalhães',
    ),
    backToTop: t('voltar ao topo ↑', 'back to top ↑'),
  },
};
