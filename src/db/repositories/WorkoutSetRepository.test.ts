import type { NewEntity } from './Repository';
import type { WorkoutSet } from '../types';
import { createTestDb } from '@/tests/db';

const EXERCISE = 'ex-bench';
const OTHER_EXERCISE = 'ex-squat';

describe('WorkoutSetRepository', () => {
  let ctx: ReturnType<typeof createTestDb>;

  const addSet = (overrides: Partial<NewEntity<WorkoutSet>> & { workoutId: string }) =>
    ctx.repos.sets.create({
      exerciseId: EXERCISE,
      order: 0,
      weightKg: 60,
      reps: 8,
      type: 'normal',
      completed: true,
      ...overrides,
    });

  beforeEach(() => {
    ctx = createTestDb();
  });

  afterEach(async () => {
    await ctx.dispose();
  });

  describe('listByWorkout', () => {
    it('returns only that workout’s active sets ordered by order', async () => {
      const workout = await ctx.repos.workouts.create({ startedAt: 1000 });
      const other = await ctx.repos.workouts.create({ startedAt: 2000 });
      await addSet({ workoutId: workout.id, order: 2, reps: 6 });
      await addSet({ workoutId: workout.id, order: 0, reps: 10 });
      const deleted = await addSet({ workoutId: workout.id, order: 1, reps: 8 });
      await addSet({ workoutId: other.id, order: 0 });
      await ctx.repos.sets.softDelete(deleted.id);

      const sets = await ctx.repos.sets.listByWorkout(workout.id);
      expect(sets.map((s) => [s.order, s.reps])).toEqual([
        [0, 10],
        [2, 6],
      ]);
    });
  });

  describe('getLastSession', () => {
    it('returns undefined when the exercise was never done', async () => {
      await expect(ctx.repos.sets.getLastSession(EXERCISE)).resolves.toBeUndefined();
    });

    it('returns the completed sets of the most recent workout by startedAt', async () => {
      const old = await ctx.repos.workouts.create({ startedAt: 1000, endedAt: 1500 });
      const recent = await ctx.repos.workouts.create({ startedAt: 5000, endedAt: 5500 });
      // Logged later but happened earlier: must not win.
      const backfilled = await ctx.repos.workouts.create({ startedAt: 3000, endedAt: 3500 });

      await addSet({ workoutId: old.id, weightKg: 50 });
      await addSet({ workoutId: recent.id, order: 1, weightKg: 72.5, reps: 6 });
      await addSet({ workoutId: recent.id, order: 0, weightKg: 70, reps: 8 });
      await addSet({ workoutId: recent.id, order: 2, weightKg: 75, completed: false });
      await addSet({ workoutId: recent.id, exerciseId: OTHER_EXERCISE, weightKg: 100 });
      await addSet({ workoutId: backfilled.id, weightKg: 65 });

      const last = await ctx.repos.sets.getLastSession(EXERCISE);

      expect(last?.workout.id).toBe(recent.id);
      expect(last?.sets.map((s) => [s.weightKg, s.reps])).toEqual([
        [70, 8],
        [72.5, 6],
      ]);
    });

    it('can exclude the workout in progress', async () => {
      const previous = await ctx.repos.workouts.create({ startedAt: 1000, endedAt: 2000 });
      const current = await ctx.repos.workouts.create({ startedAt: 3000 });
      await addSet({ workoutId: previous.id, weightKg: 60 });
      await addSet({ workoutId: current.id, weightKg: 62.5 });

      const last = await ctx.repos.sets.getLastSession(EXERCISE, { excludeWorkoutId: current.id });

      expect(last?.workout.id).toBe(previous.id);
      expect(last?.sets.map((s) => s.weightKg)).toEqual([60]);
    });

    it('ignores soft-deleted workouts and sets', async () => {
      const kept = await ctx.repos.workouts.create({ startedAt: 1000, endedAt: 2000 });
      const deletedWorkout = await ctx.repos.workouts.create({ startedAt: 3000, endedAt: 4000 });
      await addSet({ workoutId: kept.id, order: 0, weightKg: 60 });
      const deletedSet = await addSet({ workoutId: kept.id, order: 1, weightKg: 65 });
      await addSet({ workoutId: deletedWorkout.id, weightKg: 80 });
      await ctx.repos.workouts.softDelete(deletedWorkout.id);
      await ctx.repos.sets.softDelete(deletedSet.id);

      const last = await ctx.repos.sets.getLastSession(EXERCISE);

      expect(last?.workout.id).toBe(kept.id);
      expect(last?.sets.map((s) => s.weightKg)).toEqual([60]);
    });
  });
});

describe('WorkoutSetRepository.increment', () => {
  it('applies concurrent increments without losing any', async () => {
    const ctx = createTestDb();
    const workout = await ctx.repos.workouts.create({ startedAt: 1 });
    const set = await ctx.repos.sets.create({
      workoutId: workout.id,
      exerciseId: 'ex',
      order: 0,
      weightKg: 60,
      reps: 0,
      type: 'normal',
      completed: false,
    });

    await Promise.all([
      ctx.repos.sets.increment(set.id, 'weightKg', 2.5),
      ctx.repos.sets.increment(set.id, 'weightKg', 2.5),
      ctx.repos.sets.increment(set.id, 'weightKg', 2.5),
      ctx.repos.sets.increment(set.id, 'reps', -1),
    ]);

    const stored = await ctx.repos.sets.getById(set.id);
    expect(stored).toMatchObject({ weightKg: 67.5, reps: 0 });
    await ctx.dispose();
  });
});

describe('WorkoutSetRepository.listByWorkouts', () => {
  it('returns the active sets of the given workouts only', async () => {
    const ctx = createTestDb();
    const base = {
      exerciseId: 'ex',
      order: 0,
      weightKg: 1,
      reps: 1,
      type: 'normal',
      completed: true,
    } as const;
    const a = await ctx.repos.sets.create({ ...base, workoutId: 'a' });
    const b = await ctx.repos.sets.create({ ...base, workoutId: 'b' });
    await ctx.repos.sets.create({ ...base, workoutId: 'c' });
    const deleted = await ctx.repos.sets.create({ ...base, workoutId: 'a' });
    await ctx.repos.sets.softDelete(deleted.id);

    const sets = await ctx.repos.sets.listByWorkouts(['a', 'b']);
    expect(sets.map((s) => s.id).sort()).toEqual([a.id, b.id].sort());
    await expect(ctx.repos.sets.listByWorkouts([])).resolves.toEqual([]);
    await ctx.dispose();
  });
});

describe('WorkoutSetRepository.listByExercise', () => {
  it('returns the active sets of one exercise', async () => {
    const ctx = createTestDb();
    const base = {
      workoutId: 'w',
      order: 0,
      weightKg: 1,
      reps: 1,
      type: 'normal',
      completed: true,
    } as const;
    const a = await ctx.repos.sets.create({ ...base, exerciseId: 'bench' });
    await ctx.repos.sets.create({ ...base, exerciseId: 'squat' });
    const deleted = await ctx.repos.sets.create({ ...base, exerciseId: 'bench' });
    await ctx.repos.sets.softDelete(deleted.id);

    const sets = await ctx.repos.sets.listByExercise('bench');
    expect(sets.map((s) => s.id)).toEqual([a.id]);
    await ctx.dispose();
  });
});
