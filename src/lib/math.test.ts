import { roundTo2, stepValue } from './math';

describe('stepValue', () => {
  it('adds the delta without float artefacts', () => {
    expect(stepValue(0.1, 0.2)).toBe(0.3);
    expect(stepValue(60, 2.5)).toBe(62.5);
  });

  it('never goes below the minimum', () => {
    expect(stepValue(1, -2.5)).toBe(0);
    expect(stepValue(5, -10, 1)).toBe(1);
  });
});

describe('roundTo2', () => {
  it('rounds to two decimals', () => {
    expect(roundTo2(1.005 + 0.001)).toBe(1.01);
  });
});
