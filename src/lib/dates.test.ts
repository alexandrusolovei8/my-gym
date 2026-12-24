import {
  formatMonth,
  formatShortDate,
  formatWorkoutDate,
  fromDateTimeInput,
  groupByMonth,
  monthKey,
  toDateTimeInput,
} from './dates';

const at = (y: number, m: number, d: number, h = 12, min = 0) =>
  new Date(y, m, d, h, min).getTime();

describe('date formatting', () => {
  it('formats a workout date with weekday and time', () => {
    expect(formatWorkoutDate(at(2026, 11, 2, 18, 5))).toBe('mié 2 dic · 18:05');
  });

  it('formats short dates, month keys and month labels', () => {
    expect(formatShortDate(at(2026, 8, 30))).toBe('30 sept');
    expect(monthKey(at(2026, 0, 31))).toBe('2026-01');
    expect(formatMonth(at(2026, 11, 1))).toBe('Diciembre de 2026');
  });
});

describe('groupByMonth', () => {
  it('groups consecutive items by month keeping the order', () => {
    const items = [at(2026, 11, 20), at(2026, 11, 2), at(2026, 10, 28), at(2025, 11, 31)];
    const groups = groupByMonth(items, (t) => t);

    expect(groups.map((g) => [g.label, g.items.length])).toEqual([
      ['Diciembre de 2026', 2],
      ['Noviembre de 2026', 1],
      ['Diciembre de 2025', 1],
    ]);
  });

  it('returns no groups for no items', () => {
    expect(groupByMonth([], (t: number) => t)).toEqual([]);
  });
});

describe('datetime-local values', () => {
  it('round-trips local time', () => {
    const at = new Date(2026, 0, 5, 7, 9).getTime();

    expect(toDateTimeInput(at)).toBe('2026-01-05T07:09');
    expect(fromDateTimeInput('2026-01-05T07:09')).toBe(at);
  });

  it('rejects an empty or half-written value', () => {
    expect(fromDateTimeInput('')).toBeUndefined();
  });
});
