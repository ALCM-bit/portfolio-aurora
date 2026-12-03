import { LocalizedText, RichSegment, t } from './types';

/* Seção Sobre: frase de abertura, cartão "Agora", métricas, relógio, formação e princípios. */

/** Rótulo da seção. No Sobre ele é o próprio título (h2): a seção não tem título grande. */
export const aboutEyebrow = t('Sobre', 'About');

/** Trechos com emphasis: true saem em Fraunces itálico na cor --accent. */
export const aboutStatement: readonly RichSegment[] = [
  { text: t('Fullstack no papel, ', 'Full-stack on paper, ') },
  { text: t('back-end por escolha.', 'back-end by choice.'), emphasis: true },
  {
    text: t(
      ' Construo APIs em C# e .NET, modelo domínios com DDD e ajudo sistemas legados a virarem microsserviços ',
      ' I build APIs in C# and .NET, model domains with DDD, and help legacy systems become microservices ',
    ),
  },
  { text: t('sem parar a operação.', 'without halting operations.'), emphasis: true },
];

export const now = {
  label: t('Agora', 'Now'),
  company: 'MXM Sistemas',
  summary: t(
    'Full Stack Developer no módulo de Compras: modernização de legado e sustentação crítica.',
    'Full Stack Developer on the Purchasing module: legacy modernization and critical production support.',
  ),
  since: t('desde ago 2023', 'since Aug 2023'),
};

/** value é animado contando do zero; prefixo "~" e separador "–" são mantidos. */
export const metrics: {
  label: LocalizedText;
  value: string;
  unit?: LocalizedText;
  detail: LocalizedText;
}[] = [
  {
    label: t('Incidentes urgentes', 'Urgent incidents'),
    value: '~6',
    unit: t('/semana', '/week'),
    detail: t(
      'Resolvidos no módulo de Compras, mantendo o sistema estável.',
      'Resolved in the Purchasing module, keeping the system stable.',
    ),
  },
  {
    label: t('SLA cumprido', 'SLA met'),
    value: '8–40',
    unit: t('h', 'h'),
    detail: t('Conforme a criticidade de cada chamado.', "Depending on each ticket's severity."),
  },
  {
    label: t('Processos por mês', 'Cases per month'),
    value: '50–100',
    detail: t(
      'Baixados só nas partes necessárias na PGFN, acelerando a análise jurídica.',
      'Only the parts needed are downloaded at PGFN, speeding up legal review.',
    ),
  },
];

export const clockCard = {
  label: t('São Paulo · UTC−3', 'São Paulo · UTC−3'),
  detail: t('Minha hora local neste momento.', 'My local time right now.'),
};

export const education = {
  label: t('Formação', 'Education'),
  title: [
    { text: t('Da mecatrônica à ', 'From mechatronics to ') },
    { text: t('arquitetura de software.', 'software architecture.'), emphasis: true },
  ],
  items: [
    {
      years: '2017 – 2020',
      from: '2017-07',
      to: '2020-06',
      course: t('Técnico em Mecatrônica', 'Mechatronics Technician'),
      school: 'ETEC Martin Luther King',
    },
    {
      years: '2020 – 2023',
      from: '2020-01',
      to: '2023-12',
      course: t('Ciência da Computação', 'Computer Science'),
      school: 'Centro Universitário das Américas',
    },
    {
      years: '2024 – 2025',
      from: '2024-02',
      to: '2025-03',
      course: t('Pós em Arquitetura de Software', 'Postgraduate in Software Architecture'),
      school: 'FIAP',
    },
  ],
};

export const principles = {
  label: t('Como eu trabalho', 'How I work'),
  items: [
    {
      title: t('Domínio primeiro', 'Domain first'),
      text: t(
        'O negócio dá os nomes e as fronteiras.',
        'The business sets the names and the boundaries.',
      ),
    },
    {
      title: t('Acoplamento baixo', 'Low coupling'),
      text: t('Eventos e contratos explícitos.', 'Events and explicit contracts.'),
    },
    {
      title: t('Migração em fatias', 'Migration in slices'),
      text: t('Legado moderniza tela a tela.', 'Legacy gets modernized screen by screen.'),
    },
    {
      title: t('Observável', 'Observable'),
      text: t(
        'Se não dá para ver em produção, não está pronto.',
        "If you can't see it in production, it isn't done.",
      ),
    },
  ],
};
