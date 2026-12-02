import { formatDaysAgo, formatDuration, formatWeight, parseDecimal } from './format';

describe('formatWeight', () => {
  it('uses a decimal comma and drops trailing zeros', () => {
    expect(formatWeight(62.5)).toBe('62,5');
    expect(formatWeight(60)).toBe('60');
  });
});

describe('formatDuration', () => {
  it('formats minutes and seconds', () => {
    expect(formatDuration(754_000)).toBe('12:34');
    expect(formatDuration(5_000)).toBe('0:05');
  });

  it('adds hours when needed', () => {
    expect(formatDuration(3_754_000)).toBe('1:02:34');
  });

  it('clamps negative durations to zero', () => {
    expect(formatDuration(-10)).toBe('0:00');
  });
});

describe('formatDaysAgo', () => {
  const now = new Date(2026, 11, 2, 10, 0).getTime();

  it('says hoy, ayer or hace N días by calendar day', () => {
    expect(formatDaysAgo(new Date(2026, 11, 2, 0, 5).getTime(), now)).toBe('hoy');
    expect(formatDaysAgo(new Date(2026, 11, 1, 23, 59).getTime(), now)).toBe('ayer');
    expect(formatDaysAgo(new Date(2026, 10, 28, 12, 0).getTime(), now)).toBe('hace 4 días');
  });
});

describe('parseDecimal', () => {
  it('accepts comma or dot as decimal separator', () => {
    expect(parseDecimal('62,5')).toBe(62.5);
    expect(parseDecimal(' 70.25 ')).toBe(70.25);
  });

  it('returns undefined for empty or invalid input', () => {
    expect(parseDecimal('')).toBeUndefined();
    expect(parseDecimal('abc')).toBeUndefined();
  });
});
