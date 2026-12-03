import { TestBed } from '@angular/core/testing';
import { LANG, type Lang } from '../core/lang';
import { LocalizePipe, localize } from './localize.pipe';

const sobre = { pt: 'Sobre', en: 'About' };

function pipeFor(lang: Lang): LocalizePipe {
  TestBed.configureTestingModule({
    providers: [LocalizePipe, { provide: LANG, useValue: lang }],
  });
  return TestBed.inject(LocalizePipe);
}

describe('localize', () => {
  it('escolhe o texto do idioma pedido', () => {
    expect(localize(sobre, 'en')).toBe('About');
    expect(localize(sobre, 'pt')).toBe('Sobre');
  });
});

describe('LocalizePipe', () => {
  it('com LANG em inglês devolve o en', () => {
    expect(pipeFor('en').transform(sobre)).toBe('About');
  });

  it('com LANG em português devolve o pt', () => {
    expect(pipeFor('pt').transform(sobre)).toBe('Sobre');
  });
});
