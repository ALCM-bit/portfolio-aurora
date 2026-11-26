import { bandSpeed, clamp, countUpText, deckDepth, easeOutQuart, litWords } from './motion-math';

describe('motion-math', () => {
  it('clamp limita entre 0 e 1 por padrão', () => {
    expect(clamp(-2)).toBe(0);
    expect(clamp(0.4)).toBe(0.4);
    expect(clamp(3)).toBe(1);
    expect(clamp(120, -80, 80)).toBe(80);
  });

  it('easeOutQuart vai de 0 a 1 desacelerando', () => {
    expect(easeOutQuart(0)).toBe(0);
    expect(easeOutQuart(0.5)).toBeCloseTo(0.9375);
    expect(easeOutQuart(1)).toBe(1);
  });

  it('countUpText escala cada número e mantém prefixo e separador', () => {
    expect(countUpText('~6', 0)).toBe('~0');
    expect(countUpText('8–40', 0.5)).toBe('4–20');
    expect(countUpText('50–100', 1)).toBe('50–100');
  });

  it('litWords: nenhuma palavra antes de a frase subir, todas no fim', () => {
    // vh = 1000: começa quando o topo passa de 860 px e termina (altura + 280) px depois.
    expect(litWords(900, 200, 1000, 30)).toBe(0);
    expect(litWords(860, 200, 1000, 30)).toBe(0);
    expect(litWords(620, 200, 1000, 30)).toBeCloseTo(15);
    expect(litWords(380, 200, 1000, 30)).toBeCloseTo(30);
    expect(litWords(-5000, 200, 1000, 30)).toBe(30);
  });

  it('deckDepth: 0 com o próximo cartão longe, 1 quando ele cobre o atual', () => {
    expect(deckDepth(0, 600, 900)).toBe(0);
    expect(deckDepth(0, 600, 600)).toBe(0);
    expect(deckDepth(0, 600, 300)).toBeCloseTo(0.5);
    expect(deckDepth(0, 600, 0)).toBe(1);
    expect(deckDepth(100, 600, 50)).toBe(1);
  });

  it('bandSpeed: .7 px por quadro parada, acelera com a rolagem e inverte para cima', () => {
    expect(bandSpeed(0)).toBe(0.7);
    expect(bandSpeed(10)).toBeCloseTo(0.7 + 3.5);
    expect(bandSpeed(200)).toBeCloseTo(0.7 + 28);
    expect(bandSpeed(-200)).toBeCloseTo(-(0.7 + 28));
  });
});
