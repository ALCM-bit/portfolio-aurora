import { LocalizedText, t } from './types';

/** Quem é o Felipe: nome, frase do hero, fatos rápidos e links. */
export const profile = {
  name: 'Felipe Magalhães',
  fullName: 'Felipe Augusto Lopes de Carvalho Magalhães',
  initials: 'FM',
  location: t('São Paulo', 'São Paulo'),
  timezone: 'America/Sao_Paulo',
  /** Selo do hero; `null` tira o selo. */
  availability: t(
    'Aberto a conversas · São Paulo',
    'Open to conversations · São Paulo',
  ) as LocalizedText | null,
  headline: t('Back-end e arquitetura de software.', 'Back-end and software architecture.'),
  /** Frase do hero: "Construo" + um destes finais, trocando em ciclo. */
  pitchLead: t('Construo', 'I build'),
  pitchRotating: [
    t('APIs em C# e .NET', 'APIs in C# and .NET'),
    t('microsserviços', 'microservices'),
    t('domínios com DDD', 'domain models with DDD'),
    t('legados que voltam a andar', 'legacy systems that move again'),
  ],
  pitchScreenReader: t(
    'APIs em C# e .NET, microsserviços e domínios com DDD',
    'APIs in C# and .NET, microservices, and domain models with DDD',
  ),
  facts: [
    { label: t('Agora', 'Now'), value: t('MXM Sistemas', 'MXM Sistemas') },
    {
      label: t('Pós', 'Postgrad'),
      value: t('Arquitetura de Software · FIAP', 'Software Architecture · FIAP'),
    },
    { label: t('Foco', 'Focus'), value: t('.NET · DDD · AWS', '.NET · DDD · AWS') },
  ],
  /** Selo circular do hero: texto que gira no círculo e nome do link para a seção Sobre. */
  scrollBadge: {
    text: t('role a página · conheça o trabalho · ', 'keep scrolling · explore the work · '),
    /** Vem depois do texto do círculo no nome acessível: quem navega por voz lê o círculo (WCAG 2.5.3). */
    label: t('ir para a seção Sobre', 'go to the About section'),
  },
  languages: t('Português nativo · Inglês B1', 'Portuguese (native) · English (B1)'),
  links: {
    /** Cloudflare Email Routing encaminha para o Outlook pessoal. */
    email: 'contato@felipemagalhaes.dev',
    linkedin: 'https://www.linkedin.com/in/felipe-magalh%C3%A3es-2169441a5/',
    github: 'https://github.com/ALCM-bit',
    /** PDF a colocar em public/. */
    cv: '/cv-felipe-magalhaes.pdf',
  },
} as const;
