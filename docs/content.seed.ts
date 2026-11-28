/**
 * MIGRADO para src/app/content/ em 2026-11-25: edite o texto lá. Este arquivo fica só como registro.
 *
 * Conteúdo do site (tema Aurora), extraído de reference/aurora.html.
 * Fonte da verdade para o texto. Não inventar números, datas, cargos nem tecnologias.
 * Mover para src/app/content/ e dividir por arquivo (profile.ts, about.ts, career.ts, projects.ts, stack.ts).
 * Campos em LocalizedText já preparados para a versão em inglês (fase 2).
 */

export type LocalizedText = { pt: string; en?: string };
const t = (pt: string): LocalizedText => ({ pt });

/* ------------------------------------------------------------------ perfil */

export const profile = {
  name: 'Felipe Magalhães',
  fullName: 'Felipe Augusto Lopes de Carvalho Magalhães',
  initials: 'FM',
  location: t('São Paulo'),
  timezone: 'America/Sao_Paulo',
  /** Selo do hero. Ver docs/OPEN-QUESTIONS.md: confirmar se fica. */
  availability: t('Aberto a conversas · São Paulo'),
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

/* ------------------------------------------------------------------ faixas */

export const bands = {
  primary: [
    'C#',
    '.NET 8',
    'DDD',
    'Microsserviços',
    'AWS',
    'Clean Architecture',
    'Docker',
    'Mensageria',
  ],
  secondary: [
    'Angular',
    'TypeScript',
    'SQL',
    'Oracle',
    'MongoDB',
    'Terraform',
    'Kubernetes',
    'SpecFlow',
  ],
} as const;

/* ------------------------------------------------------------------ sobre */

/** Trechos com emphasis: true saem em Fraunces itálico na cor --accent. */
export const aboutStatement: { text: LocalizedText; emphasis?: boolean }[] = [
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

/* ------------------------------------------------------------------ experiência */

export const experienceSection = {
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

/* ------------------------------------------------------------------ projetos */

export const projectsSection = {
  eyebrow: t('Projetos'),
  title: [{ text: t('Trabalhos ') }, { text: t('selecionados'), emphasis: true }],
  intro: t('Três projetos, três formas de organizar um sistema.'),
};

/** theme: cor fixa do cartão (docs/DESIGN.md §1, "Cor fixa por bloco"). */
export const projects = [
  {
    slug: 'processavideo',
    theme: 'purple',
    context: t('Hackathon FIAP · equipe de 5 · três repositórios'),
    title: { plain: 'Processa', emphasis: 'Video' },
    summary: t(
      'O usuário envia vídeos e recebe um .zip com os quadros extraídos. A API em .NET responde rápido e entrega o trabalho pesado a uma fila, para aguentar picos sem perder pedidos.',
    ),
    decisions: [
      { requirement: t('Não perder pedidos em pico'), decision: 'fila SQS' },
      { requirement: t('Vários vídeos ao mesmo tempo'), decision: 'Lambda + auto scaling' },
      { requirement: t('Acesso protegido'), decision: 'Cognito + WAF' },
      { requirement: t('Status por usuário'), decision: 'DynamoDB' },
    ],
    tags: ['.NET', 'DDD', 'Clean Architecture', 'SpecFlow', 'Python', 'Terraform', 'AWS'],
    links: [
      { label: 'API', url: 'https://github.com/GRUPO28/FIAP-ProcessaVideo-API', primary: true },
      { label: 'Lambda', url: 'https://github.com/GRUPO28/FIAP-ProcessaVideo-Lambda' },
      { label: 'Infra', url: 'https://github.com/GRUPO28/FIAP-ProcessaVideo-Infra' },
      { label: 'Vídeo', url: 'https://www.youtube.com/watch?v=4K4dPU7XRlw' },
    ],
    team: ['Eric Silva', 'Felipe Magalhães', 'Higor Hotz', 'Paulo Avelino', 'Victor Duarte'],
    diagram: {
      kind: 'pipeline',
      ariaLabel: t(
        'Caminho de um vídeo em sete etapas: login, upload, guardar, enfileirar, processar, empacotar e avisar',
      ),
      caption: t('1 a 3 respondem na hora · 4 a 7 rodam em segundo plano'),
      steps: [
        { n: 1, title: t('Login'), service: 'Cognito' },
        { n: 2, title: t('Upload'), service: 'API .NET · ECS' },
        { n: 3, title: t('Guardar'), service: 'DynamoDB · S3' },
        { n: 4, title: t('Enfileirar'), service: 'SQS' },
        { n: 5, title: t('Processar'), service: 'Lambda · Python' },
        { n: 6, title: t('Empacotar'), service: '.zip no S3' },
        { n: 7, title: t('Avisar'), service: 'e-mail pelo SES' },
      ],
    },
  },
  {
    slug: 'slimegoals',
    theme: 'celadon',
    context: t('Projeto pessoal · em desenvolvimento'),
    title: { plain: 'Slime', emphasis: 'Goals' },
    summary: t(
      'Gerenciador de metas diárias e semanais com lembretes, check-ins e relatórios. Roda primeiro no Linux e depois no Android. O Core não conhece UI, banco nem plataforma, e um teste de arquitetura garante isso.',
    ),
    tags: ['.NET 10', 'Avalonia 12', 'MVVM', 'SQLite', 'Dapper', 'xUnit v3'],
    links: [{ label: 'Repositório', url: 'https://github.com/ALCM-bit/SlimeGoals', primary: true }],
    diagram: {
      kind: 'orbit',
      ariaLabel: t('Arquitetura hexagonal: o Core no centro e quatro adaptadores em órbita'),
      caption: t('arquitetura hexagonal · os adaptadores giram, o Core fica'),
      core: { title: 'Core', sub: t('domínio') },
      adapters: ['Avalonia UI', 'SQLite', 'Linux', 'Android'],
    },
  },
  {
    slug: 'controle-de-pedidos',
    theme: 'orchid',
    context: t('Tech Challenge FIAP · em equipe'),
    title: { plain: 'Controle de ', emphasis: 'pedidos' },
    summary: t(
      'Autoatendimento de fast-food com quatro módulos definidos por Event Storming, pagamento por webhook do Mercado Pago e deploy em Docker Compose e Kubernetes.',
    ),
    tags: ['C# · .NET', 'DDD', 'Clean Architecture', 'MongoDB Atlas', 'Docker', 'Kubernetes'],
    links: [
      {
        label: 'Repositório',
        url: 'https://github.com/ALCM-bit/TechChalange_ControleDePedidos',
        primary: true,
      },
    ],
    diagram: {
      kind: 'modules',
      ariaLabel: t(
        'Um pedido passa por quatro módulos: clientes, produtos, pedidos e checkout, e termina com a confirmação de pagamento',
      ),
      caption: t('monólito modular · um pedido atravessa os quatro módulos'),
      modules: [t('Clientes'), t('Produtos'), t('Pedidos'), t('Checkout')],
      final: { title: 'webhook Mercado Pago', status: t('pago ✓') },
    },
  },
] as const;

/* ------------------------------------------------------------------ stack */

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

export const stackSection = {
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

/* ------------------------------------------------------------------ contato */

export const contact = {
  eyebrow: t('Contato'),
  title: [
    { text: t('Vamos construir') },
    { text: t('algo '), lineBreakBefore: true },
    { text: t('sólido?'), emphasis: true },
  ],
  copyButton: { idle: t('copiar e-mail'), done: t('copiado!'), fallback: t('selecionado') },
  form: {
    fields: {
      name: t('Nome'),
      email: t('E-mail'),
      company: t('Empresa (opcional)'),
      message: t('Mensagem'),
    },
    submit: t('Enviar mensagem'),
    sending: t('Enviando…'),
    success: t('Mensagem enviada. Respondo em até 2 dias úteis.'),
    rateLimited: t('Muitas tentativas. Tente de novo em alguns minutos.'),
    failed: t('Não consegui enviar agora. Escreva direto para o e-mail ao lado.'),
    privacy: t('Uso seus dados só para responder esta mensagem. Nada é guardado.'),
  },
  footer: {
    copyright: t('© 2026 Felipe Augusto Lopes de Carvalho Magalhães'),
    backToTop: t('voltar ao topo ↑'),
  },
};

/* ------------------------------------------------------------------ navegação */

export const nav = [
  { id: 'sobre', label: t('Sobre'), hideOnMobile: true },
  { id: 'experiencia', label: t('Experiência'), hideOnMobile: true },
  { id: 'projetos', label: t('Projetos') },
  { id: 'stack', label: t('Stack'), hideOnMobile: true },
  { id: 'contato', label: t('Contato'), cta: true },
];
