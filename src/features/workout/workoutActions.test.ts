import { createTestDb } from '@/tests/db';
import { createWorkoutActions } from './workoutActions';

const BENCH = 'seed-press-de-banca';
const ROW = 'seed-remo-con-barra';

describe('workoutActions', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let actions: ReturnType<typeof createWorkoutActions>;

  beforeEach(() => {
    ctx = createTestDb();
    actions = createWorkoutActions(ctx.repos);
  });

  afterEach(async () => {
    await ctx.dispose();
  });

  /** Creates a finished past workout with completed bench sets. */
  const seedPastBench = async (values: [number, number][]) => {
    const past = await ctx.repos.workouts.create({ startedAt: 1000, endedAt: 2000 });
    for (const [order, [weightKg, reps]] of values.entries()) {
      await ctx.repos.sets.create({
        workoutId: past.id,
        exerciseId: BENCH,
        order,
        weightKg,
        reps,
        type: 'normal',
        completed: true,
      });
    }
  };

  it('startWorkout reuses the workout in progress', async () => {
    const first = await actions.startWorkout();
    const second = await actions.startWorkout();
    expect(second.id).toBe(first.id);
    expect(first.endedAt).toBeUndefined();
  });

  it('addExercise creates one empty set when there is no history, and is idempotent', async () => {
    const workout = await actions.startWorkout();
    await actions.addExercise(workout.id, BENCH);
    await actions.addExercise(workout.id, BENCH);

    const sets = await ctx.repos.sets.listByWorkout(workout.id);
    expect(sets).toHaveLength(1);
    expect(sets[0]).toMatchObject({ weightKg: 0, reps: 0, completed: false, order: 0 });
  });

  it('prefills new sets from the last session, then from the previous set', async () => {
    await seedPastBench([
      [60, 8],
      [62.5, 6],
    ]);
    const workout = await actions.startWorkout();

    await actions.addExercise(workout.id, BENCH);
    await actions.addSet(workout.id, BENCH);
    const third = await actions.addSet(workout.id, BENCH);

    const sets = await ctx.repos.sets.listByWorkout(workout.id);
    expect(sets.map((s) => [s.order, s.weightKg, s.reps])).toEqual([
      [0, 60, 8],
      [1, 62.5, 6],
      [2, 62.5, 6],
    ]);
    expect(third.completed).toBe(false);
  });

  it('updates, duplicates and deletes sets', async () => {
    const workout = await actions.startWorkout();
    await actions.addExercise(workout.id, BENCH);
    const [set] = await ctx.repos.sets.listByWorkout(workout.id);
    if (!set) throw new Error('expected a set');

    await actions.updateSet(set.id, { weightKg: 80, reps: 5, completed: true });
    const copy = await actions.duplicateSet(set.id);
    expect(copy).toMatchObject({ weightKg: 80, reps: 5, completed: false, order: 1 });

    await actions.deleteSet(set.id);
    const remaining = await ctx.repos.sets.listByWorkout(workout.id);
    expect(remaining.map((s) => s.id)).toEqual([copy?.id]);
  });

  it('removeExercise deletes only that exercise’s sets', async () => {
    const workout = await actions.startWorkout();
    await actions.addExercise(workout.id, BENCH);
    await actions.addSet(workout.id, BENCH);
    await actions.addExercise(workout.id, ROW);

    await actions.removeExercise(workout.id, BENCH);

    const sets = await ctx.repos.sets.listByWorkout(workout.id);
    expect(sets.map((s) => s.exerciseId)).toEqual([ROW]);
  });

  it('finishWorkout sets endedAt and can discard incomplete sets', async () => {
    const workout = await actions.startWorkout();
    await actions.addExercise(workout.id, BENCH);
    const done = await actions.addSet(workout.id, BENCH);
    await actions.updateSet(done.id, { completed: true });

    await actions.finishWorkout(workout.id, { discardIncomplete: true });

    const finished = await ctx.repos.workouts.getById(workout.id);
    expect(finished?.endedAt).toBeDefined();
    await expect(ctx.repos.workouts.getInProgress()).resolves.toBeUndefined();
    const sets = await ctx.repos.sets.listByWorkout(workout.id);
    expect(sets.map((s) => s.id)).toEqual([done.id]);
  });

  it('finishing while paused closes the pause, so it does not count as training time', async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    try {
      vi.setSystemTime(0);
      const workout = await actions.startWorkout();
      vi.setSystemTime(30 * 60_000);
      await actions.pauseWorkout(workout.id);
      vi.setSystemTime(50 * 60_000);
      await actions.finishWorkout(workout.id, { discardIncomplete: false });

      const finished = await ctx.repos.workouts.getById(workout.id);
      expect(finished).toMatchObject({ endedAt: 50 * 60_000, pausedMs: 20 * 60_000 });
      expect(finished).not.toHaveProperty('pausedAt');
    } finally {
      vi.useRealTimers();
    }
  });

  it('replaceExercise keeps the sets and the place, and merges into an existing exercise', async () => {
    const workout = await actions.startWorkout();
    await actions.addExercise(workout.id, BENCH);
    await actions.addExercise(workout.id, ROW);
    const [bench] = (await ctx.repos.sets.listByWorkout(workout.id)).filter(
      (s) => s.exerciseId === BENCH,
    );
    if (!bench) throw new Error('expected a set');
    await actions.updateSet(bench.id, { weightKg: 60, reps: 8, completed: true });
    await actions.moveExercise(workout.id, [BENCH, ROW], ROW, -1);

    await actions.replaceExercise(workout.id, BENCH, 'seed-press-con-mancuernas');
    const swapped = await ctx.repos.sets.getById(bench.id);
    expect(swapped).toMatchObject({
      exerciseId: 'seed-press-con-mancuernas',
      weightKg: 60,
      reps: 8,
      completed: true,
    });
    expect((await ctx.repos.workouts.getById(workout.id))?.exerciseOrder).toEqual([
      ROW,
      'seed-press-con-mancuernas',
    ]);

    // Into an exercise already in the workout: sets are appended after its own.
    await actions.replaceExercise(workout.id, 'seed-press-con-mancuernas', ROW);
    const rows = (await ctx.repos.sets.listByWorkout(workout.id)).filter(
      (s) => s.exerciseId === ROW,
    );
    expect(rows.map((s) => s.order).sort()).toEqual([0, 1]);
    expect((await ctx.repos.workouts.getById(workout.id))?.exerciseOrder).toEqual([ROW]);
  });

  it('discardWorkout soft-deletes the workout and its sets', async () => {
    const workout = await actions.startWorkout();
    await actions.addExercise(workout.id, BENCH);

    await actions.discardWorkout(workout.id);

    await expect(ctx.repos.workouts.getById(workout.id)).resolves.toBeUndefined();
    await expect(ctx.repos.sets.listByWorkout(workout.id)).resolves.toEqual([]);
  });

  it('createCustomExercise stores a trimmed custom exercise', async () => {
    const exercise = await actions.createCustomExercise('  Press raro ', 'shoulders');
    expect(exercise).toMatchObject({
      name: 'Press raro',
      muscleGroup: 'shoulders',
      equipment: 'other',
      isCustom: true,
    });
  });
});

describe('workoutActions (routines, notes and undo)', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let actions: ReturnType<typeof createWorkoutActions>;

  beforeEach(() => {
    ctx = createTestDb();
    actions = createWorkoutActions(ctx.repos);
  });

  afterEach(async () => {
    await ctx.dispose();
  });

  it('startFromRoutine creates the target sets in routine order, prefilled from last time', async () => {
    const past = await ctx.repos.workouts.create({ startedAt: 1, endedAt: 2 });
    await ctx.repos.sets.create({
      workoutId: past.id,
      exerciseId: 'row',
      order: 0,
      weightKg: 70,
      reps: 10,
      type: 'normal',
      completed: true,
    });
    const routine = await ctx.repos.routines.create({
      name: 'Tirón',
      items: [
        { exerciseId: 'curl', order: 1, targetSets: 1, targetReps: '10-12' },
        { exerciseId: 'row', order: 0, targetSets: 2 },
      ],
    });

    const workout = await actions.startFromRoutine(routine.id);

    expect(workout.routineId).toBe(routine.id);
    const sets = await ctx.repos.sets.listByWorkout(workout.id);
    const sorted = [...sets].sort((a, b) => a.createdAt - b.createdAt);
    expect(sorted.map((s) => [s.exerciseId, s.order, s.weightKg, s.reps])).toEqual([
      ['row', 0, 70, 10],
      ['row', 1, 70, 10],
      ['curl', 0, 0, 10],
    ]);
  });

  it('startFromRoutine returns the workout already in progress', async () => {
    const current = await actions.startWorkout();
    const routine = await ctx.repos.routines.create({ name: 'X', items: [] });
    await expect(actions.startFromRoutine(routine.id)).resolves.toEqual(current);
  });

  it('updates notes', async () => {
    const workout = await actions.startWorkout();
    await actions.updateNotes(workout.id, '  Buen día  ');
    expect((await ctx.repos.workouts.getById(workout.id))?.notes).toBe('Buen día');
  });

  it('deleteWorkout can be undone, keeping earlier deleted sets deleted', async () => {
    const workout = await actions.startWorkout();
    await actions.addExercise(workout.id, 'bench');
    const extra = await actions.addSet(workout.id, 'bench');
    await actions.deleteSet(extra.id);

    const deleted = await actions.deleteWorkout(workout.id);
    await expect(ctx.repos.workouts.getById(workout.id)).resolves.toBeUndefined();

    await actions.restoreWorkout(deleted);
    await expect(ctx.repos.workouts.getById(workout.id)).resolves.toBeDefined();
    const sets = await ctx.repos.sets.listByWorkout(workout.id);
    expect(sets).toHaveLength(1);
    expect(sets[0]?.id).not.toBe(extra.id);
  });
});
