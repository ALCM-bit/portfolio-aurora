import { LocalizePipe } from './localize.pipe';

describe('LocalizePipe', () => {
  it('na v1 mostra o texto em português, mesmo com tradução', () => {
    expect(new LocalizePipe().transform({ pt: 'Sobre', en: 'About' })).toBe('Sobre');
  });
});
