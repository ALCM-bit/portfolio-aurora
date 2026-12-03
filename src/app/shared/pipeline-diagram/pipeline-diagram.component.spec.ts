import { TestBed } from '@angular/core/testing';
import { projects, type PipelineDiagram as PipelineData } from '../../content';
import { LANG } from '../../core/lang';
import { PipelineDiagram } from './pipeline-diagram.component';

const pipeline = projects.find((project) => project.diagram.kind === 'pipeline')!
  .diagram as PipelineData;

describe('PipelineDiagram', () => {
  afterEach(() => TestBed.resetTestingModule());

  async function render(): Promise<SVGSVGElement> {
    const fixture = TestBed.createComponent(PipelineDiagram);
    fixture.componentRef.setInput('diagram', pipeline);
    await fixture.whenStable();
    return (fixture.nativeElement as HTMLElement).querySelector<SVGSVGElement>('svg.pipe')!;
  }
  const nodes = (svg: SVGSVGElement) => [...svg.querySelectorAll<SVGGElement>(':scope > g.nd')];
  const text = (node: Element, kind: 'n' | 't' | 's') => node.querySelector(`text.${kind}`)!;
  const attrs = (el: Element, ...names: string[]) => names.map((name) => el.getAttribute(name));

  it('é uma imagem para leitores de tela, com o caminho descrito no aria-label', async () => {
    const svg = await render();
    expect(attrs(svg, 'role', 'aria-label', 'viewBox')).toEqual([
      'img',
      'Caminho de um vídeo em sete etapas: login, upload, guardar, enfileirar, processar, empacotar e avisar',
      '0 0 400 340',
    ]);
  });

  it('desenha os 7 nós com número, etapa e serviço, na ordem do conteúdo', async () => {
    const all = nodes(await render());
    expect(all).toHaveLength(7);
    expect(all.map((node) => text(node, 'n').textContent)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
    ]);
    expect(all.map((node) => text(node, 't').textContent)).toEqual([
      'Login',
      'Upload',
      'Guardar',
      'Enfileirar',
      'Processar',
      'Empacotar',
      'Avisar',
    ]);
    expect(all.map((node) => text(node, 's').textContent)).toEqual([
      'Cognito',
      'API .NET · ECS',
      'DynamoDB · S3',
      'SQS',
      'Lambda · Python',
      '.zip no S3',
      'e-mail pelo SES',
    ]);
  });

  it('em /en, etapas e serviços saem em inglês', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LANG, useValue: 'en' }] });
    const all = nodes(await render());
    expect(all.map((node) => text(node, 's').textContent)).toEqual([
      'Cognito',
      '.NET API · ECS',
      'DynamoDB · S3',
      'SQS',
      'Lambda · Python',
      '.zip in S3',
      'email via SES',
    ]);
  });

  it('usa a geometria do protótipo: a serpentina, o lugar de cada nó e o tempo em que ele acende', async () => {
    const svg = await render();
    expect([...svg.querySelectorAll('path')].map((path) => attrs(path, 'class', 'd'))).toEqual([
      ['p-base', 'M56 90H344V200H56V310H200'],
      ['p-run', 'M56 90H344V200H56V310H200'],
    ]);
    const all = nodes(svg);
    expect(all.map((node) => attrs(node.querySelector('circle')!, 'cx', 'cy', 'r'))).toEqual([
      ['56', '90', '15'],
      ['200', '90', '15'],
      ['344', '90', '15'],
      ['344', '200', '15'],
      ['200', '200', '15'],
      ['56', '200', '15'],
      ['200', '310', '15'],
    ]);
    expect(all.map((node) => attrs(text(node, 'n'), 'x', 'y'))).toEqual([
      ['56', '94.5'],
      ['200', '94.5'],
      ['344', '94.5'],
      ['344', '204.5'],
      ['200', '204.5'],
      ['56', '204.5'],
      ['200', '314.5'],
    ]);
    // Título e serviço: acima dos nós da 1ª linha e do 6º, abaixo do 4º e do 5º, à direita do 7º.
    expect(
      all.map((node) => [...attrs(text(node, 't'), 'x', 'y'), ...attrs(text(node, 's'), 'x', 'y')]),
    ).toEqual([
      ['56', '50', '56', '66'],
      ['200', '50', '200', '66'],
      ['344', '50', '344', '66'],
      ['344', '240', '344', '256'],
      ['200', '240', '200', '256'],
      ['56', '158', '56', '174'],
      ['226', '308', '226', '324'],
    ]);
    expect(all.map((node) => node.style.getPropertyValue('--d'))).toEqual([
      '0s',
      '.86s',
      '1.73s',
      '2.39s',
      '3.25s',
      '4.12s',
      '5.64s',
    ]);
  });

  it('só a última etapa alinha o texto pelo começo (.st), ao lado do nó', async () => {
    const all = nodes(await render());
    expect(
      all.map((node) =>
        [text(node, 't'), text(node, 's')].map((el) => el.classList.contains('st')),
      ),
    ).toEqual([
      [false, false],
      [false, false],
      [false, false],
      [false, false],
      [false, false],
      [false, false],
      [true, true],
    ]);
  });
});
