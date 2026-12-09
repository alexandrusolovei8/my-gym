import { summarizeWorkout, type SummarySet } from './workoutSummary';

const set = (overrides: Partial<SummarySet> = {}): SummarySet => ({
  exerciseId: 'bench',
  weightKg: 60,
  reps: 10,
  type: 'normal',
  completed: true,
  ...overrides,
});

describe('summarizeWorkout', () => {
  it('summarises an empty workout', () => {
    expect(summarizeWorkout(60_000, [])).toEqual({
      durationMs: 60_000,
      exerciseCount: 0,
      completedSets: 0,
      incompleteSets: 0,
      volumeKg: 0,
    });
  });

  it('leaves exercises logged in seconds out of the volume', () => {
    const summary = summarizeWorkout(
      0,
      [set(), set({ exerciseId: 'wall-sit', reps: 45 })],
      new Set(['wall-sit']),
    );
    expect(summary.volumeKg).toBe(600);
    expect(summary.completedSets).toBe(2);
  });

  it('counts exercises and sets and sums the volume of completed working sets', () => {
    const summary = summarizeWorkout(3_600_000, [
      set(),
      set({ weightKg: 62.5, reps: 8 }),
      set({ type: 'warmup', weightKg: 40 }),
      set({ completed: false, weightKg: 100 }),
      set({ exerciseId: 'row', weightKg: 50, reps: 12, type: 'failure' }),
    ]);

    expect(summary).toEqual({
      durationMs: 3_600_000,
      exerciseCount: 2,
      completedSets: 4,
      incompleteSets: 1,
      volumeKg: 600 + 500 + 600,
    });
  });
});
