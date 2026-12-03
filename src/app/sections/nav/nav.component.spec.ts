import { Component } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { LANG } from '../../core/lang';
import { ThemeService } from '../../core/theme.service';
import { SpyDirective } from '../../directives/spy.directive';
import { Nav } from './nav.component';
import {
  installFakeIntersectionObserver,
  type FakeIntersection,
} from '../../../testing/fake-intersection-observer';

@Component({
  imports: [Nav, SpyDirective],
  template: `
    <app-nav />
    <section appSpy id="hero"></section>
    <section appSpy="sobre" id="sobre"></section>
    <section appSpy="projetos" id="projetos"></section>
  `,
})
class Page {}

describe('Nav', () => {
  let io: FakeIntersection;
  let fixture: ComponentFixture<Page>;

  beforeEach(async () => {
    io = installFakeIntersectionObserver();
    fixture = TestBed.createComponent(Page);
    await fixture.whenStable();
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    io.restore();
  });

  const root = () => fixture.nativeElement as HTMLElement;
  const link = (id: string) => root().querySelector(`nav a[href="/#${id}"]`)!;
  const enter = async (id: string) => {
    io.enter(root().querySelector(`#${id}`)!);
    await fixture.whenStable();
  };

  it('mostra logo, links do conteúdo e o CTA; os marcados com h somem no celular', () => {
    const nav = root().querySelector('nav')!;
    expect(nav.getAttribute('aria-label')).toBe('Seções');
    const links = [...nav.querySelectorAll('a')].map((a) => [
      a.getAttribute('href'),
      a.textContent?.trim(),
      a.className,
    ]);
    expect(links).toEqual([
      ['/#topo', 'FM', 'logo'],
      ['/#sobre', 'Sobre', 'h'],
      ['/#experiencia', 'Experiência', 'h'],
      ['/#projetos', 'Projetos', ''],
      ['/#stack', 'Stack', 'h'],
      ['/#contato', 'Contato', 'cta'],
      ['/en', 'EN', 'lang'],
    ]);
    // o nome acessível contém o texto visível (WCAG 2.5.3): quem navega por voz diz "FM"
    expect(link('topo').getAttribute('aria-label')).toBe('FM, Início');
  });

  it('em / o link de idioma leva a /en, no idioma de destino e antes do botão de tema', () => {
    const a = root().querySelector<HTMLAnchorElement>('nav a.lang')!;
    expect(a.getAttribute('href')).toBe('/en');
    expect(a.getAttribute('hreflang')).toBe('en');
    expect(a.getAttribute('lang')).toBe('en');
    expect(a.getAttribute('aria-label')).toBe('EN, View in English');
    expect(a.nextElementSibling?.tagName).toBe('BUTTON');
  });

  it('uma divisória decorativa separa a navegação do idioma e do tema; o globo é decorativo', () => {
    const a = root().querySelector<HTMLAnchorElement>('nav a.lang')!;
    const sep = a.previousElementSibling!;
    expect(sep.classList.contains('sep')).toBe(true);
    expect(sep.getAttribute('aria-hidden')).toBe('true');
    expect(sep.previousElementSibling?.classList.contains('cta')).toBe(true);
    expect(a.querySelector('svg')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('o botão de tema chama toggle()', () => {
    const toggle = vi
      .spyOn(TestBed.inject(ThemeService), 'toggle')
      .mockImplementation(() => undefined);
    const button = root().querySelector<HTMLButtonElement>('nav button')!;
    expect(button.getAttribute('aria-label')).toBe('Alternar entre tema claro e escuro');
    button.click();
    expect(toggle).toHaveBeenCalledOnce();
  });

  it('a seção no meio da tela marca o link dela', async () => {
    expect(io.rootMarginOf(root().querySelector('#sobre')!)).toBe('-45% 0px -50% 0px');
    await enter('sobre');
    expect(link('sobre').classList.contains('on')).toBe(true);
    await enter('projetos');
    expect(link('sobre').classList.contains('on')).toBe(false);
    expect(link('projetos').classList.contains('on')).toBe(true);
  });

  it('hero e contato não marcam nenhum link', async () => {
    await enter('projetos');
    await enter('hero');
    expect(root().querySelectorAll('nav a.on').length).toBe(0);
  });
});

describe('Nav em inglês', () => {
  it('o link de idioma leva a / em português', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LANG, useValue: 'en' }] });
    const io = installFakeIntersectionObserver();
    const fixture = TestBed.createComponent(Page);
    await fixture.whenStable();
    const a = (fixture.nativeElement as HTMLElement).querySelector<HTMLAnchorElement>(
      'nav a.lang',
    )!;
    expect(a.getAttribute('href')).toBe('/');
    expect(a.getAttribute('hreflang')).toBe('pt-BR');
    expect(a.getAttribute('lang')).toBe('pt-BR');
    expect(a.getAttribute('aria-label')).toBe('PT, Ver em português');
    expect(a.textContent?.trim()).toBe('PT');
    TestBed.resetTestingModule();
    io.restore();
  });
});
