import { buildHistoryEntries, formatExerciseList } from './history';

const set = (
  workoutId: string,
  exerciseId: string,
  createdAt: number,
  weightKg = 50,
  reps = 10,
) => ({
  workoutId,
  exerciseId,
  createdAt,
  order: 0,
  weightKg,
  reps,
  type: 'normal' as const,
  completed: true,
});

describe('buildHistoryEntries', () => {
  it('summarises each workout and lists exercises in the order they were done', () => {
    const workouts = [
      { id: 'w2', startedAt: 10_000, endedAt: 70_000 },
      { id: 'w1', startedAt: 0, endedAt: 3_600_000 },
    ];
    const sets = [
      set('w1', 'row', 30),
      set('w1', 'bench', 10),
      set('w1', 'bench', 20, 60, 5),
      set('w2', 'squat', 5),
      set('unknown', 'bench', 1),
    ];
    const names = new Map([
      ['bench', 'Press de banca'],
      ['row', 'Remo con barra'],
      ['squat', 'Sentadilla'],
    ]);

    const entries = buildHistoryEntries(workouts, sets, names);

    expect(entries.map((e) => e.workout.id)).toEqual(['w2', 'w1']);
    expect(entries[1]?.exerciseNames).toEqual(['Press de banca', 'Remo con barra']);
    expect(entries[1]?.summary).toMatchObject({
      durationMs: 3_600_000,
      exerciseCount: 2,
      completedSets: 3,
      volumeKg: 500 + 300 + 500,
    });
    expect(entries[0]?.summary.durationMs).toBe(60_000);
  });

  it('handles workouts without sets and unknown exercise names', () => {
    const [entry] = buildHistoryEntries(
      [{ id: 'w', startedAt: 0 }],
      [set('w', 'ghost', 1)],
      new Map(),
    );
    expect(entry?.exerciseNames).toEqual(['?']);
    expect(entry?.summary.durationMs).toBe(0);
  });
});

describe('formatExerciseList', () => {
  it('lists up to two names and counts the rest', () => {
    expect(formatExerciseList(['A'])).toBe('A');
    expect(formatExerciseList(['A', 'B'])).toBe('A, B');
    expect(formatExerciseList(['A', 'B', 'C', 'D'])).toBe('A, B y 2 más');
  });
});
