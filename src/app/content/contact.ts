import { profile } from './profile';
import { t } from './types';

/* Seção Contato e rodapé. O formulário (form) só aparece na fase 1.3. */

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
  copyButton: { idle: t('copiar e-mail'), done: t('copiado!'), fallback: t('selecionado') },
  /** Link para baixar o PDF de profile.links.cv. */
  cv: { label: t('Currículo (PDF)') },
  form: {
    fields: {
      name: t('Nome'),
      email: t('E-mail'),
      company: t('Empresa (opcional)'),
      message: t('Mensagem'),
    },
    submit: t('Enviar mensagem'),
    sending: t('Enviando…'),
    success: t('Mensagem enviada. Respondo em até 2 dias úteis.'),
    rateLimited: t('Muitas tentativas. Tente de novo em alguns minutos.'),
    failed: t('Não consegui enviar agora. Escreva direto para o e-mail ao lado.'),
    privacy: t('Uso seus dados só para responder esta mensagem. Nada é guardado.'),
  },
  footer: {
    copyright: t('© 2026 Felipe Augusto Lopes de Carvalho Magalhães'),
    backToTop: t('voltar ao topo ↑'),
  },
};
