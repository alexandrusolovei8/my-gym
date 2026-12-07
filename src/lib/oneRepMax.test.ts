import { estimateOneRepMax, isReliableEstimate } from './oneRepMax';

describe('estimateOneRepMax (Epley)', () => {
  it('applies weight × (1 + reps / 30)', () => {
    expect(estimateOneRepMax(100, 10)).toBe(133.33);
    expect(estimateOneRepMax(60, 5)).toBe(70);
  });

  it('returns the weight itself for a single rep', () => {
    expect(estimateOneRepMax(140, 1)).toBe(140);
  });

  it('returns 0 without weight or reps', () => {
    expect(estimateOneRepMax(0, 10)).toBe(0);
    expect(estimateOneRepMax(100, 0)).toBe(0);
  });
});

describe('isReliableEstimate', () => {
  it('trusts 1 to 12 reps only', () => {
    expect(isReliableEstimate(1)).toBe(true);
    expect(isReliableEstimate(12)).toBe(true);
    expect(isReliableEstimate(13)).toBe(false);
    expect(isReliableEstimate(0)).toBe(false);
  });
});
