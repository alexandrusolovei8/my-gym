import { compareEs, normalizeText, slugify } from './text';

describe('normalizeText', () => {
  it('lowercases, strips accents and collapses spaces', () => {
    expect(normalizeText('  Press  Banca Inclinádo ')).toBe('press banca inclinado');
  });

  it('keeps the ñ base letter', () => {
    expect(normalizeText('Español')).toBe('espanol');
  });
});

describe('slugify', () => {
  it('builds a dash-separated slug', () => {
    expect(slugify('Curl de bíceps (barra Z)')).toBe('curl-de-biceps-barra-z');
  });
});

describe('compareEs', () => {
  it('sorts accented names next to their unaccented equivalents', () => {
    expect(['Remo', 'Ábdominales', 'Curl'].sort(compareEs)).toEqual([
      'Ábdominales',
      'Curl',
      'Remo',
    ]);
  });
});
