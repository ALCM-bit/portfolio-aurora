import { LocalizedText, t } from './types';

export interface NavItem {
  /** id da seção de destino. */
  readonly id: string;
  readonly label: LocalizedText;
  /** Some abaixo de 720 px. */
  readonly hideOnMobile?: boolean;
  /** Pílula invertida no fim do menu. */
  readonly cta?: boolean;
}

/** Itens do menu, na ordem da página. `id` é o id da seção. */
export const nav: readonly NavItem[] = [
  { id: 'sobre', label: t('Sobre'), hideOnMobile: true },
  { id: 'experiencia', label: t('Experiência'), hideOnMobile: true },
  { id: 'projetos', label: t('Projetos') },
  { id: 'stack', label: t('Stack'), hideOnMobile: true },
  { id: 'contato', label: t('Contato'), cta: true },
];

/** Rótulos para leitores de tela. O do logo vai depois das iniciais visíveis ("FM, Início"; WCAG 2.5.3). */
export const navLabels = {
  landmark: t('Seções'),
  home: t('Início'),
  themeToggle: t('Alternar entre tema claro e escuro'),
};
