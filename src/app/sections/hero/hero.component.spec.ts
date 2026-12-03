import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { profile } from '../../content';
import type { LocalizedText } from '../../content/types';
import { installFakeCanvas, type FakeCanvas } from '../../../testing/fake-canvas';
import {
  installFakeIntersectionObserver,
  type FakeIntersection,
} from '../../../testing/fake-intersection-observer';
import { installFakeRaf, type FakeRaf } from '../../../testing/fake-raf';
import { Hero, badgeTextLength } from './hero.component';

describe('Hero', () => {
  let fake: FakeCanvas;
  let raf: FakeRaf;
  let io: FakeIntersection;
  const availability = profile.availability;

  beforeEach(() => {
    fake = installFakeCanvas();
    raf = installFakeRaf();
    io = installFakeIntersectionObserver();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    fake.restore();
    raf.restore();
    io.restore();
    (profile as { availability: LocalizedText | null }).availability = availability;
  });

  async function render(): Promise<HTMLElement> {
    const fixture: ComponentFixture<Hero> = TestBed.createComponent(Hero);
    await fixture.whenStable();
    return fixture.nativeElement;
  }
  const texts = (root: Element, selector: string) =>
    [...root.querySelectorAll(selector)].map((el) => el.textContent);

  it('mostra o selo, o nome em duas linhas e os fatos do conteúdo', async () => {
    const el = await render();
    expect(el.querySelector('.kicker')?.textContent).toBe('Aberto a conversas · São Paulo');
    const h1 = el.querySelector('h1')!;
    expect(h1.getAttribute('aria-label')).toBe('Felipe Magalhães');
    expect(texts(h1, '.ln')).toEqual(['Felipe', 'Magalhães']);
    expect(h1.querySelector('.ln + .ln em')?.textContent).toBe('Magalhães');
    expect(texts(el, '.facts dt')).toEqual(['Agora', 'Pós', 'Foco']);
    expect(texts(el, '.facts dd')).toEqual([
      'MXM Sistemas',
      'Arquitetura de Software · FIAP',
      '.NET · DDD · AWS',
    ]);
  });

  it('a frase gira pelos quatro finais e repete o primeiro; o leitor de tela ouve a frase inteira', async () => {
    const el = await render();
    const lead = el.querySelector('.pitch .lead')!;
    expect(lead.textContent).toBe('Back-end e arquitetura de software.');
    expect(lead.nextSibling?.textContent).toBe('Construo ');
    expect(el.querySelector('.rot')?.getAttribute('aria-hidden')).toBe('true');
    expect(texts(el, '.rot-in span')).toEqual([
      'APIs em C# e .NET',
      'microsserviços',
      'domínios com DDD',
      'legados que voltam a andar',
      'APIs em C# e .NET',
    ]);
    expect(el.querySelector('.pitch .sr')?.textContent).toBe(
      'APIs em C# e .NET, microsserviços e domínios com DDD',
    );
  });

  it('o selo giratório leva para #sobre; o nome acessível começa pelo texto do círculo (WCAG 2.5.3)', async () => {
    const el = await render();
    const badge = el.querySelector('a.badge')!;
    expect(badge.getAttribute('href')).toBe('/#sobre');
    expect(badge.querySelector('textPath')?.textContent).toBe(
      'role a página · conheça o trabalho · ',
    );
    expect(badge.getAttribute('aria-label')).toBe(
      'role a página · conheça o trabalho · ir para a seção Sobre',
    );
  });

  it('sem availability no conteúdo, o selo some', async () => {
    (profile as { availability: LocalizedText | null }).availability = null;
    const el = await render();
    expect(el.querySelector('.kicker')).toBeNull();
    expect(el.querySelector('h1')).not.toBeNull();
  });

  it('a aurora fica atrás do conteúdo, dentro do hero', async () => {
    const el = await render();
    expect(
      el.querySelector('section.hero > app-aurora-canvas[aria-hidden="true"] + .grain'),
    ).not.toBeNull();
  });
});

describe('badgeTextLength', () => {
  const circle = 2 * Math.PI * 46;

  it('deixa o espaço final como folga da emenda: 36 de 37 letras ocupam 36/37 do círculo', () => {
    expect(badgeTextLength('role a página · conheça o trabalho · ')).toBeCloseTo(
      (circle * 36) / 37,
      1,
    );
  });

  it('sem espaço final, o texto ocupa o círculo inteiro', () => {
    expect(badgeTextLength('abc')).toBeCloseTo(circle, 1);
  });
});
