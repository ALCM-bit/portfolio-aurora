import { SectionHeading, t } from './types';

/* Seção Experiência: o acordeão de empregos. */

export const experienceSection: SectionHeading = {
  eyebrow: t('Experiência'),
  title: [{ text: t('Onde eu ') }, { text: t('trabalhei'), emphasis: true }],
};

export const jobs = [
  {
    id: 'mxm',
    when: t('ago 2023 — agora'),
    from: '2023-08',
    to: null,
    company: 'MXM Sistemas',
    role: t('Full Stack Developer Júnior'),
    openByDefault: true,
    highlights: [
      {
        title: t('Modernização de legado'),
        text: t(
          'Migro telas de .NET Framework para microbackends em .NET 8 e microfrontends em Angular.',
        ),
      },
      {
        title: t('Sustentação crítica'),
        text: t(
          'Resolvo cerca de 6 incidentes urgentes por semana em Compras, com SLAs de 8 a 40 horas.',
        ),
      },
      {
        title: t('Framework interna'),
        text: t(
          'Desenvolvo telas críticas e componentes reutilizáveis que padronizam novas funcionalidades.',
        ),
      },
    ],
  },
  {
    id: 'pgfn',
    when: t('nov 2021 — set 2023'),
    from: '2021-11',
    to: '2023-09',
    company: 'PGFN',
    role: t('Software Developer · Procuradoria-Geral da Fazenda Nacional'),
    openByDefault: false,
    highlights: [
      {
        title: t('Distribuição automática'),
        text: t(
          'Em equipe, automação que encaminha processos aos responsáveis corretos e reduz retrabalho.',
        ),
      },
      {
        title: t('Download seletivo'),
        text: t('Rotina que baixa só as partes necessárias de 50 a 100 processos por mês.'),
      },
      {
        title: t('Sistema de ponto'),
        text: t('Registro de entradas e saídas do departamento, com relatório mensal.'),
      },
    ],
  },
];
