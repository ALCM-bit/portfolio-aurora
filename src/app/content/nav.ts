import { LocalizedText, t } from './types';

export type NavItem = {
  /** id da seção de destino. */
  readonly id: string;
  readonly label: LocalizedText;
  /** Some abaixo de 720 px. */
  readonly hideOnMobile?: boolean;
  /** Pílula invertida no fim do menu. */
  readonly cta?: boolean;
};

/** Itens do menu, na ordem da página. `id` é o id da seção. */
export const nav: readonly NavItem[] = [
  { id: 'sobre', label: t('Sobre'), hideOnMobile: true },
  { id: 'experiencia', label: t('Experiência'), hideOnMobile: true },
  { id: 'projetos', label: t('Projetos') },
  { id: 'stack', label: t('Stack'), hideOnMobile: true },
  { id: 'contato', label: t('Contato'), cta: true },
];

/** Rótulos para leitores de tela (os mesmos do protótipo). */
export const navLabels = {
  landmark: t('Seções'),
  home: t('Início'),
  themeToggle: t('Alternar entre tema claro e escuro'),
};
