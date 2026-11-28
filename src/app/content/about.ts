import { LocalizedText, RichSegment, t } from './types';

/* Seção Sobre: frase de abertura, cartão "Agora", métricas, relógio, formação e princípios. */

/** Rótulo da seção. No Sobre ele é o próprio título (h2): a seção não tem título grande. */
export const aboutEyebrow = t('Sobre');

/** Trechos com emphasis: true saem em Fraunces itálico na cor --accent. */
export const aboutStatement: readonly RichSegment[] = [
  { text: t('Fullstack no papel, ') },
  { text: t('back-end por escolha.'), emphasis: true },
  {
    text: t(
      ' Construo APIs em C# e .NET, modelo domínios com DDD e ajudo sistemas legados a virarem microsserviços ',
    ),
  },
  { text: t('sem parar a operação.'), emphasis: true },
];

export const now = {
  label: t('Agora'),
  company: 'MXM Sistemas',
  summary: t(
    'Full Stack Developer no módulo de Compras: modernização de legado e sustentação crítica.',
  ),
  since: t('desde ago 2023'),
};

/** value é animado contando do zero; prefixo "~" e separador "–" são mantidos. */
export const metrics: {
  label: LocalizedText;
  value: string;
  unit?: LocalizedText;
  detail: LocalizedText;
}[] = [
  {
    label: t('Incidentes urgentes'),
    value: '~6',
    unit: t('/semana'),
    detail: t('Resolvidos no módulo de Compras, mantendo o sistema estável.'),
  },
  {
    label: t('SLA cumprido'),
    value: '8–40',
    unit: t('h'),
    detail: t('Conforme a criticidade de cada chamado.'),
  },
  {
    label: t('Processos por mês'),
    value: '50–100',
    detail: t('Baixados só nas partes necessárias na PGFN, acelerando a análise jurídica.'),
  },
];

export const clockCard = {
  label: t('São Paulo · UTC−3'),
  detail: t('Minha hora local neste momento.'),
};

export const education = {
  label: t('Formação'),
  title: [
    { text: t('Da mecatrônica à ') },
    { text: t('arquitetura de software.'), emphasis: true },
  ],
  items: [
    {
      years: '2017 – 2020',
      from: '2017-07',
      to: '2020-06',
      course: t('Técnico em Mecatrônica'),
      school: 'ETEC Martin Luther King',
    },
    {
      years: '2020 – 2023',
      from: '2020-01',
      to: '2023-12',
      course: t('Ciência da Computação'),
      school: 'Centro Universitário das Américas',
    },
    {
      years: '2024 – 2025',
      from: '2024-02',
      to: '2025-03',
      course: t('Pós em Arquitetura de Software'),
      school: 'FIAP',
    },
  ],
};

export const principles = {
  label: t('Como eu trabalho'),
  items: [
    { title: t('Domínio primeiro'), text: t('O negócio dá os nomes e as fronteiras.') },
    { title: t('Acoplamento baixo'), text: t('Eventos e contratos explícitos.') },
    { title: t('Migração em fatias'), text: t('Legado moderniza tela a tela.') },
    { title: t('Observável'), text: t('Se não dá para ver em produção, não está pronto.') },
  ],
};
