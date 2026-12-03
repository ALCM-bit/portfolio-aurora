import { Component } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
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
    ]);
    // o nome acessível contém o texto visível (WCAG 2.5.3): quem navega por voz diz "FM"
    expect(link('topo').getAttribute('aria-label')).toBe('FM, Início');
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
