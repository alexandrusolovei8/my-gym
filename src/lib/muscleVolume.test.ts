import { addWeeks, weeklyMuscleSets, type MuscleSet } from './muscleVolume';

const monday = new Date(2026, 11, 7).getTime();
const set = (overrides: Partial<MuscleSet> = {}): MuscleSet => ({
  muscleGroup: 'chest',
  type: 'normal',
  completed: true,
  performedAt: monday + 3_600_000,
  ...overrides,
});

describe('weeklyMuscleSets', () => {
  it('counts completed working sets of the week, busiest group first', () => {
    const sets = [
      set(),
      set({ muscleGroup: 'back' }),
      set({ muscleGroup: 'back', type: 'failure' }),
      set({ type: 'warmup' }),
      set({ completed: false }),
      set({ performedAt: monday - 1 }),
      set({ performedAt: addWeeks(monday, 1) }),
    ];

    expect(weeklyMuscleSets(sets, monday)).toEqual([
      { muscleGroup: 'back', sets: 2 },
      { muscleGroup: 'chest', sets: 1 },
    ]);
  });

  it('moves by calendar weeks', () => {
    expect(addWeeks(monday, -1)).toBe(new Date(2026, 10, 30).getTime());
  });
});
