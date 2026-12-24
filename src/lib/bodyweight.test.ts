import { bodyweightEntries } from './bodyweight';

const at = (day: number, hour: number) => new Date(2026, 11, day, hour).getTime();

describe('bodyweightEntries', () => {
  it('keeps one value per day, the latest one, oldest first', () => {
    const entries = bodyweightEntries([
      { id: 'c', startedAt: at(9, 18), bodyweightKg: 77 },
      { id: 'a', startedAt: at(7, 9), bodyweightKg: 79 },
      { id: 'b', startedAt: at(7, 20), bodyweightKg: 78.5 },
      { id: 'd', startedAt: at(10, 18) },
    ]);

    expect(entries.map((entry) => [entry.workoutId, entry.kg])).toEqual([
      ['b', 78.5],
      ['c', 77],
    ]);
  });
});
