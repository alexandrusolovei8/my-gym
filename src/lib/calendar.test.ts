import { dayKey, monthGrid, startOfWeek, weeklyStreak } from './calendar';

const at = (y: number, m: number, d: number, h = 12) => new Date(y, m, d, h).getTime();

describe('dayKey and startOfWeek', () => {
  it('uses the local calendar day', () => {
    expect(dayKey(at(2026, 11, 7, 23))).toBe('2026-12-07');
  });

  it('returns the Monday of the week', () => {
    expect(startOfWeek(at(2026, 11, 7))).toBe(new Date(2026, 11, 7).getTime()); // Monday
    expect(startOfWeek(at(2026, 11, 13))).toBe(new Date(2026, 11, 7).getTime()); // Sunday
  });
});

describe('monthGrid', () => {
  it('starts on Monday and pads to full weeks', () => {
    const weeks = monthGrid(2026, 11); // December 2026 starts on a Tuesday
    expect(weeks[0]?.[0]).toBeNull();
    expect(weeks[0]?.[1]).toEqual({ key: '2026-12-01', day: 1 });
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(weeks.flat().filter(Boolean)).toHaveLength(31);
  });
});

describe('weeklyStreak', () => {
  const now = at(2026, 11, 9); // Wednesday

  it('counts consecutive weeks including the current one', () => {
    expect(weeklyStreak([at(2026, 11, 8), at(2026, 11, 2), at(2026, 10, 24)], now)).toBe(3);
  });

  it('does not break the streak during a week not yet trained', () => {
    expect(weeklyStreak([at(2026, 11, 2), at(2026, 10, 25)], now)).toBe(2);
  });

  it('breaks on a missed week', () => {
    expect(weeklyStreak([at(2026, 11, 8), at(2026, 10, 24)], now)).toBe(1);
    expect(weeklyStreak([at(2026, 10, 20)], now)).toBe(0);
  });

  it('is 0 without workouts', () => {
    expect(weeklyStreak([], now)).toBe(0);
  });
});
