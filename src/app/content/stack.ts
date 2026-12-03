import { LocalizedText, SectionHeading, same, t } from './types';

/* Seção Stack: três colunas de ferramentas com nível. */

export type SkillLevel = 'basic' | 'competent' | 'experienced';
export const skillLevelLabel: Record<SkillLevel, LocalizedText> = {
  basic: t('básico', 'basic'),
  competent: t('competente', 'competent'),
  experienced: t('experiente', 'experienced'),
};
/** Largura da barra de nível. */
export const skillLevelWidth: Record<SkillLevel, string> = {
  basic: '34%',
  competent: '67%',
  experienced: '100%',
};

export const stackSection: SectionHeading = {
  eyebrow: t('Stack', 'Stack'),
  title: [
    { text: t('Ferramentas do ', 'Tools I use ') },
    { text: t('dia a dia', 'every day'), emphasis: true },
  ],
  intro: t(
    'Os níveis são os do meu currículo: básico, competente e experiente.',
    'The levels match my résumé: basic, competent, and experienced.',
  ),
};

export const stack: {
  name: LocalizedText;
  note: LocalizedText;
  secondary?: boolean;
  skills: { name: LocalizedText; level: SkillLevel }[];
}[] = [
  {
    name: t('Back-end', 'Back-end'),
    note: t('onde passo a maior parte do tempo', 'where I spend most of my time'),
    skills: [
      { name: same('C#'), level: 'experienced' },
      { name: same('.NET'), level: 'experienced' },
      { name: same('SQL'), level: 'competent' },
      { name: same('Oracle'), level: 'competent' },
      { name: same('MongoDB'), level: 'basic' },
    ],
  },
  {
    name: t('Arquitetura e nuvem', 'Architecture and cloud'),
    note: t('como as peças se encaixam', 'how the pieces fit together'),
    skills: [
      { name: t('Microsserviços', 'Microservices'), level: 'competent' },
      { name: same('DDD'), level: 'competent' },
      { name: same('Docker'), level: 'competent' },
      { name: same('AWS'), level: 'competent' },
    ],
  },
  {
    name: t('Front-end', 'Front-end'),
    note: t('o bastante para entregar ponta a ponta', 'enough to ship end to end'),
    secondary: true,
    skills: [
      { name: same('Angular'), level: 'competent' },
      { name: same('TypeScript'), level: 'competent' },
      { name: same('HTML'), level: 'competent' },
      { name: same('CSS'), level: 'competent' },
      { name: same('JavaScript'), level: 'basic' },
    ],
  },
];
