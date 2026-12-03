import { LocalizedText, SectionHeading, same, t } from './types';

/* Seção Projetos: o deck de cartões, cada um com o seu diagrama. */

export type ProjectTheme = 'purple' | 'celadon' | 'orchid';
export interface ProjectLink {
  readonly label: LocalizedText;
  readonly url: string;
  readonly primary?: boolean;
}

/** Caminho em etapas numeradas (ProcessaVideo). */
export interface PipelineDiagram {
  readonly kind: 'pipeline';
  readonly ariaLabel: LocalizedText;
  readonly caption: LocalizedText;
  readonly steps: readonly {
    readonly n: number;
    readonly title: LocalizedText;
    readonly service: LocalizedText;
  }[];
}
/** Núcleo com adaptadores em órbita (SlimeGoals). */
export interface OrbitDiagram {
  readonly kind: 'orbit';
  readonly ariaLabel: LocalizedText;
  readonly caption: LocalizedText;
  readonly core: { readonly title: string; readonly sub: LocalizedText };
  readonly adapters: readonly string[];
}
/** Pedido atravessando módulos (Controle de pedidos). */
export interface ModulesDiagram {
  readonly kind: 'modules';
  readonly ariaLabel: LocalizedText;
  readonly caption: LocalizedText;
  /** Rótulo de cada módulo no diagrama, seguido do número ("módulo 1"). */
  readonly moduleLabel: LocalizedText;
  readonly modules: readonly LocalizedText[];
  readonly final: { readonly title: LocalizedText; readonly status: LocalizedText };
}
export type ProjectDiagram = PipelineDiagram | OrbitDiagram | ModulesDiagram;

export interface Project {
  readonly slug: string;
  readonly theme: ProjectTheme;
  readonly context: LocalizedText;
  /** `emphasis` sai em itálico logo depois de `plain`; nomes de produto usam `same`. */
  readonly title: { readonly plain: LocalizedText; readonly emphasis: LocalizedText };
  readonly summary: LocalizedText;
  /** Requisito → decisão de arquitetura. */
  readonly decisions?: readonly {
    readonly requirement: LocalizedText;
    readonly decision: LocalizedText;
  }[];
  readonly tags: readonly string[];
  readonly links: readonly ProjectLink[];
  readonly team?: readonly string[];
  readonly diagram: ProjectDiagram;
}

export const projectsSection: SectionHeading = {
  eyebrow: t('Projetos', 'Projects'),
  title: [
    { text: t('Trabalhos ', 'Selected ') },
    { text: t('selecionados', 'work'), emphasis: true },
  ],
  intro: t(
    'Três projetos, três formas de organizar um sistema.',
    'Three projects, three ways to structure a system.',
  ),
};

/** theme: cor fixa do cartão (docs/DESIGN.md §1, "Cor fixa por bloco"). */
export const projects: readonly Project[] = [
  {
    slug: 'processavideo',
    theme: 'purple',
    context: t(
      'Hackathon FIAP · equipe de 5 · três repositórios',
      'FIAP Hackathon · team of 5 · three repositories',
    ),
    title: { plain: same('Processa'), emphasis: same('Video') },
    summary: t(
      'O usuário envia vídeos e recebe um .zip com os quadros extraídos. A API em .NET responde rápido e entrega o trabalho pesado a uma fila, para aguentar picos sem perder pedidos.',
      'Users upload videos and get back a .zip with the extracted frames. The .NET API responds fast and hands the heavy lifting to a queue, so it can handle spikes without losing requests.',
    ),
    decisions: [
      {
        requirement: t('Não perder pedidos em pico', 'No lost requests at peak'),
        decision: t('fila SQS', 'SQS queue'),
      },
      {
        requirement: t('Vários vídeos ao mesmo tempo', 'Many videos at once'),
        decision: same('Lambda + auto scaling'),
      },
      { requirement: t('Acesso protegido', 'Protected access'), decision: same('Cognito + WAF') },
      { requirement: t('Status por usuário', 'Per-user status'), decision: same('DynamoDB') },
    ],
    tags: ['.NET', 'DDD', 'Clean Architecture', 'SpecFlow', 'Python', 'Terraform', 'AWS'],
    links: [
      {
        label: same('API'),
        url: 'https://github.com/GRUPO28/FIAP-ProcessaVideo-API',
        primary: true,
      },
      { label: same('Lambda'), url: 'https://github.com/GRUPO28/FIAP-ProcessaVideo-Lambda' },
      { label: same('Infra'), url: 'https://github.com/GRUPO28/FIAP-ProcessaVideo-Infra' },
      { label: t('Vídeo', 'Video'), url: 'https://www.youtube.com/watch?v=4K4dPU7XRlw' },
    ],
    team: ['Eric Silva', 'Felipe Magalhães', 'Higor Hotz', 'Paulo Avelino', 'Victor Duarte'],
    diagram: {
      kind: 'pipeline',
      ariaLabel: t(
        'Caminho de um vídeo em sete etapas: login, upload, guardar, enfileirar, processar, empacotar e avisar',
        "A video's path in seven steps: log in, upload, store, queue, process, package, and notify",
      ),
      caption: t(
        '1 a 3 respondem na hora · 4 a 7 rodam em segundo plano',
        '1 to 3 respond right away · 4 to 7 run in the background',
      ),
      steps: [
        { n: 1, title: t('Login', 'Log in'), service: same('Cognito') },
        { n: 2, title: t('Upload', 'Upload'), service: t('API .NET · ECS', '.NET API · ECS') },
        { n: 3, title: t('Guardar', 'Store'), service: same('DynamoDB · S3') },
        { n: 4, title: t('Enfileirar', 'Queue'), service: same('SQS') },
        { n: 5, title: t('Processar', 'Process'), service: same('Lambda · Python') },
        { n: 6, title: t('Empacotar', 'Package'), service: t('.zip no S3', '.zip in S3') },
        { n: 7, title: t('Avisar', 'Notify'), service: t('e-mail pelo SES', 'email via SES') },
      ],
    },
  },
  {
    slug: 'slimegoals',
    theme: 'celadon',
    context: t('Projeto pessoal · em desenvolvimento', 'Personal project · in development'),
    title: { plain: same('Slime'), emphasis: same('Goals') },
    summary: t(
      'Gerenciador de metas diárias e semanais com lembretes, check-ins e relatórios. Roda primeiro no Linux e depois no Android. O Core não conhece UI, banco nem plataforma, e um teste de arquitetura garante isso.',
      'A daily and weekly goal tracker with reminders, check-ins, and reports. It runs on Linux first, then on Android. The Core knows nothing about UI, database, or platform, and an architecture test enforces it.',
    ),
    tags: ['.NET 10', 'Avalonia 12', 'MVVM', 'SQLite', 'Dapper', 'xUnit v3'],
    links: [
      {
        label: t('Repositório', 'Repository'),
        url: 'https://github.com/ALCM-bit/SlimeGoals',
        primary: true,
      },
    ],
    diagram: {
      kind: 'orbit',
      ariaLabel: t(
        'Arquitetura hexagonal: o Core no centro e quatro adaptadores em órbita',
        'Hexagonal architecture: the Core at the center and four adapters in orbit',
      ),
      caption: t(
        'arquitetura hexagonal · os adaptadores giram, o Core fica',
        'hexagonal architecture · the adapters orbit, the Core stays put',
      ),
      core: { title: 'Core', sub: t('domínio', 'domain') },
      adapters: ['Avalonia UI', 'SQLite', 'Linux', 'Android'],
    },
  },
  {
    slug: 'controle-de-pedidos',
    theme: 'orchid',
    context: t('Tech Challenge FIAP · em equipe', 'FIAP Tech Challenge · team project'),
    title: { plain: t('Controle de ', 'Order '), emphasis: t('pedidos', 'management') },
    summary: t(
      'Autoatendimento de fast-food com quatro módulos definidos por Event Storming, pagamento por webhook do Mercado Pago e deploy em Docker Compose e Kubernetes.',
      'Fast-food self-service ordering with four modules defined through Event Storming, payment via Mercado Pago webhook, and deployment on Docker Compose and Kubernetes.',
    ),
    tags: ['C# · .NET', 'DDD', 'Clean Architecture', 'MongoDB Atlas', 'Docker', 'Kubernetes'],
    links: [
      {
        label: t('Repositório', 'Repository'),
        url: 'https://github.com/ALCM-bit/TechChalange_ControleDePedidos',
        primary: true,
      },
    ],
    diagram: {
      kind: 'modules',
      ariaLabel: t(
        'Um pedido passa por quatro módulos: clientes, produtos, pedidos e checkout, e termina com a confirmação de pagamento',
        'An order goes through four modules: customers, products, orders, and checkout, and ends with the payment confirmation',
      ),
      caption: t(
        'monólito modular · um pedido atravessa os quatro módulos',
        'modular monolith · an order crosses all four modules',
      ),
      moduleLabel: t('módulo', 'module'),
      modules: [
        t('Clientes', 'Customers'),
        t('Produtos', 'Products'),
        t('Pedidos', 'Orders'),
        t('Checkout', 'Checkout'),
      ],
      final: {
        title: t('webhook Mercado Pago', 'Mercado Pago webhook'),
        status: t('pago ✓', 'paid ✓'),
      },
    },
  },
];
