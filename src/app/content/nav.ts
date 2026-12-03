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
  { id: 'sobre', label: t('Sobre', 'About'), hideOnMobile: true },
  { id: 'experiencia', label: t('Experiência', 'Experience'), hideOnMobile: true },
  { id: 'projetos', label: t('Projetos', 'Projects') },
  { id: 'stack', label: t('Stack', 'Stack'), hideOnMobile: true },
  { id: 'contato', label: t('Contato', 'Contact'), cta: true },
];

/** Rótulos para leitores de tela. O do logo vai depois das iniciais visíveis ("FM, Início"; WCAG 2.5.3). */
export const navLabels = {
  landmark: t('Seções', 'Sections'),
  home: t('Início', 'Home'),
  themeToggle: t('Alternar entre tema claro e escuro', 'Switch between light and dark theme'),
  /**
   * Link para a outra versão da página. O texto e o rótulo saem no idioma de destino (`toEn.label.en` em `/`,
   * `toPt.label.pt` em `/en`). O nome acessível começa pelo código visível ("EN, View in English"; WCAG 2.5.3).
   */
  language: {
    toEn: { code: 'EN', label: t('Ver em inglês', 'View in English') },
    toPt: { code: 'PT', label: t('Ver em português', 'View in Portuguese') },
  },
};
