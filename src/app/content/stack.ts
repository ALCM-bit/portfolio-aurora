import { LocalizedText, SectionHeading, t } from './types';

/* Seção Stack: três colunas de ferramentas com nível. */

export type SkillLevel = 'basic' | 'competent' | 'experienced';
export const skillLevelLabel: Record<SkillLevel, LocalizedText> = {
  basic: t('básico'),
  competent: t('competente'),
  experienced: t('experiente'),
};
/** Largura da barra de nível. */
export const skillLevelWidth: Record<SkillLevel, string> = {
  basic: '34%',
  competent: '67%',
  experienced: '100%',
};

export const stackSection: SectionHeading = {
  eyebrow: t('Stack'),
  title: [{ text: t('Ferramentas do ') }, { text: t('dia a dia'), emphasis: true }],
  intro: t('Os níveis são os do meu currículo: básico, competente e experiente.'),
};

export const stack: {
  name: LocalizedText;
  note: LocalizedText;
  secondary?: boolean;
  skills: { name: string; level: SkillLevel }[];
}[] = [
  {
    name: t('Back-end'),
    note: t('onde passo a maior parte do tempo'),
    skills: [
      { name: 'C#', level: 'experienced' },
      { name: '.NET', level: 'experienced' },
      { name: 'SQL', level: 'competent' },
      { name: 'Oracle', level: 'competent' },
      { name: 'MongoDB', level: 'basic' },
    ],
  },
  {
    name: t('Arquitetura e nuvem'),
    note: t('como as peças se encaixam'),
    skills: [
      { name: 'Microsserviços', level: 'competent' },
      { name: 'DDD', level: 'competent' },
      { name: 'Docker', level: 'competent' },
      { name: 'AWS', level: 'competent' },
    ],
  },
  {
    name: t('Front-end'),
    note: t('o bastante para entregar ponta a ponta'),
    secondary: true,
    skills: [
      { name: 'Angular', level: 'competent' },
      { name: 'TypeScript', level: 'competent' },
      { name: 'HTML', level: 'competent' },
      { name: 'CSS', level: 'competent' },
      { name: 'JavaScript', level: 'basic' },
    ],
  },
];
