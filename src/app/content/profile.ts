import { LocalizedText, t } from './types';

/** Quem é o Felipe: nome, frase do hero, fatos rápidos e links. */
export const profile = {
  name: 'Felipe Magalhães',
  fullName: 'Felipe Augusto Lopes de Carvalho Magalhães',
  initials: 'FM',
  location: t('São Paulo'),
  timezone: 'America/Sao_Paulo',
  /** Selo do hero; `null` tira o selo. Ver docs/OPEN-QUESTIONS.md #3: confirmar se fica. */
  availability: t('Aberto a conversas · São Paulo') as LocalizedText | null,
  headline: t('Back-end e arquitetura de software.'),
  /** Frase do hero: "Construo" + um destes finais, trocando em ciclo. */
  pitchLead: t('Construo'),
  pitchRotating: [
    t('APIs em C# e .NET'),
    t('microsserviços'),
    t('domínios com DDD'),
    t('legados que voltam a andar'),
  ],
  pitchScreenReader: t('APIs em C# e .NET, microsserviços e domínios com DDD'),
  facts: [
    { label: t('Agora'), value: t('MXM Sistemas') },
    { label: t('Pós'), value: t('Arquitetura de Software · FIAP') },
    { label: t('Foco'), value: t('.NET · DDD · AWS') },
  ],
  /** Selo circular do hero: texto que gira no círculo e nome do link para a seção Sobre. */
  scrollBadge: {
    text: t('role a página · conheça o trabalho · '),
    /** Vem depois do texto do círculo no nome acessível: quem navega por voz lê o círculo (WCAG 2.5.3). */
    label: t('ir para a seção Sobre'),
  },
  languages: t('Português nativo · Inglês B1'),
  links: {
    /** Ver docs/OPEN-QUESTIONS.md: trocar pelo e-mail do domínio quando existir. */
    email: 'falcm-bit@outlook.com',
    linkedin: 'https://www.linkedin.com/in/felipe-magalh%C3%A3es-2169441a5/',
    github: 'https://github.com/ALCM-bit',
    /** PDF a colocar em public/. */
    cv: '/cv-felipe-magalhaes.pdf',
  },
} as const;
