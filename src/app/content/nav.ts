import { t } from './types';

/** Itens do menu, na ordem da página. `id` é o id da seção. */
export const nav = [
  { id: 'sobre', label: t('Sobre'), hideOnMobile: true },
  { id: 'experiencia', label: t('Experiência'), hideOnMobile: true },
  { id: 'projetos', label: t('Projetos') },
  { id: 'stack', label: t('Stack'), hideOnMobile: true },
  { id: 'contato', label: t('Contato'), cta: true },
];
