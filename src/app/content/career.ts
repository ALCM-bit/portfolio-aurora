import { SectionHeading, t } from './types';

/* Seção Experiência: o acordeão de empregos. */

export const experienceSection: SectionHeading = {
  eyebrow: t('Experiência', 'Experience'),
  title: [
    { text: t('Onde eu ', "Where I've ") },
    { text: t('trabalhei', 'worked'), emphasis: true },
  ],
};

export const jobs = [
  {
    id: 'mxm',
    when: t('ago 2023 — agora', 'Aug 2023 — present'),
    from: '2023-08',
    to: null,
    company: 'MXM Sistemas',
    role: t('Full Stack Developer Júnior', 'Junior Full Stack Developer'),
    openByDefault: true,
    highlights: [
      {
        title: t('Modernização de legado', 'Legacy modernization'),
        text: t(
          'Migro telas de .NET Framework para microbackends em .NET 8 e microfrontends em Angular.',
          'I migrate .NET Framework screens to micro-backends in .NET 8 and micro-frontends in Angular.',
        ),
      },
      {
        title: t('Sustentação crítica', 'Critical production support'),
        text: t(
          'Resolvo cerca de 6 incidentes urgentes por semana em Compras, com SLAs de 8 a 40 horas.',
          'I resolve about 6 urgent incidents a week in Purchasing, with SLAs of 8 to 40 hours.',
        ),
      },
      {
        title: t('Framework interna', 'Internal framework'),
        text: t(
          'Desenvolvo telas críticas e componentes reutilizáveis que padronizam novas funcionalidades.',
          'I build critical screens and reusable components that standardize new features.',
        ),
      },
    ],
  },
  {
    id: 'pgfn',
    when: t('nov 2021 — set 2023', 'Nov 2021 — Sep 2023'),
    from: '2021-11',
    to: '2023-09',
    company: 'PGFN',
    role: t(
      'Software Developer · Procuradoria-Geral da Fazenda Nacional',
      'Software Developer · Procuradoria-Geral da Fazenda Nacional',
    ),
    openByDefault: false,
    highlights: [
      {
        title: t('Distribuição automática', 'Automatic case routing'),
        text: t(
          'Em equipe, automação que encaminha processos aos responsáveis corretos e reduz retrabalho.',
          'Team-built automation that routes cases to the right owners and cuts rework.',
        ),
      },
      {
        title: t('Download seletivo', 'Selective download'),
        text: t(
          'Rotina que baixa só as partes necessárias de 50 a 100 processos por mês.',
          'A routine that downloads only the parts needed from 50 to 100 cases a month.',
        ),
      },
      {
        title: t('Sistema de ponto', 'Time clock system'),
        text: t(
          'Registro de entradas e saídas do departamento, com relatório mensal.',
          "Records the department's clock-ins and clock-outs, with a monthly report.",
        ),
      },
    ],
  },
];
