import { createTestDb } from '@/tests/db';
import { createWorkoutActions } from '@/features/workout/workoutActions';
import { createRoutineActions } from './routineActions';

describe('routineActions', () => {
  let ctx: ReturnType<typeof createTestDb>;
  let routines: ReturnType<typeof createRoutineActions>;

  beforeEach(() => {
    ctx = createTestDb();
    routines = createRoutineActions(ctx.repos);
  });

  afterEach(async () => {
    await ctx.dispose();
  });

  const items = async (id: string) => (await ctx.repos.routines.getById(id))?.items ?? [];

  it('creates, renames and edits items', async () => {
    const routine = await routines.createRoutine('  Torso ');
    expect(routine).toMatchObject({ name: 'Torso', items: [] });

    await routines.rename(routine.id, 'Torso A');
    await routines.rename(routine.id, '   '); // ignored
    expect((await ctx.repos.routines.getById(routine.id))?.name).toBe('Torso A');

    await routines.addExercise(routine.id, 'bench');
    await routines.addExercise(routine.id, 'row');
    await routines.moveExercise(routine.id, 'row', -1);
    await routines.setTargets(routine.id, 'bench', { targetReps: '8-12' });
    await routines.removeExercise(routine.id, 'missing');

    expect(await items(routine.id)).toEqual([
      { exerciseId: 'row', order: 0, targetSets: 3 },
      { exerciseId: 'bench', order: 1, targetSets: 3, targetReps: '8-12' },
    ]);
  });

  it('applies concurrent target-set steps without losing any', async () => {
    const routine = await routines.createRoutine('Pierna');
    await routines.addExercise(routine.id, 'squat');

    await Promise.all([
      routines.stepTargetSets(routine.id, 'squat', 1),
      routines.stepTargetSets(routine.id, 'squat', 1),
      routines.stepTargetSets(routine.id, 'squat', 1),
    ]);

    expect((await items(routine.id))[0]?.targetSets).toBe(6);
  });

  it('deletes and restores a routine', async () => {
    const routine = await routines.createRoutine('Pierna');
    await routines.deleteRoutine(routine.id);
    await expect(ctx.repos.routines.getById(routine.id)).resolves.toBeUndefined();
    await routines.restoreRoutine(routine.id);
    await expect(ctx.repos.routines.getById(routine.id)).resolves.toBeDefined();
  });

  it('keeps the workouts logged with a routine after deleting it', async () => {
    const workouts = createWorkoutActions(ctx.repos);
    const routine = await routines.createRoutine('Pierna');
    await routines.addExercise(routine.id, 'squat');
    const workout = await workouts.startFromRoutine(routine.id);
    await workouts.finishWorkout(workout.id, { discardIncomplete: false });
    const setsBefore = await ctx.repos.sets.listByWorkout(workout.id);
    expect(setsBefore.length).toBeGreaterThan(0);

    await routines.deleteRoutine(routine.id);

    await expect(ctx.repos.workouts.getById(workout.id)).resolves.toMatchObject({
      routineId: routine.id,
    });
    await expect(ctx.repos.sets.listByWorkout(workout.id)).resolves.toEqual(setsBefore);
  });

  it('creates a routine from a workout', async () => {
    const workouts = createWorkoutActions(ctx.repos);
    const workout = await workouts.startWorkout();
    await workouts.addExercise(workout.id, 'bench');
    const second = await workouts.addSet(workout.id, 'bench');
    await workouts.updateSet(second.id, { reps: 8, completed: true });
    await workouts.addExercise(workout.id, 'row');

    const routine = await routines.createFromWorkout(workout.id, 'Del martes');

    expect(routine.items).toEqual([
      { exerciseId: 'bench', order: 0, targetSets: 2, targetReps: '8' },
      { exerciseId: 'row', order: 1, targetSets: 1 },
    ]);
  });
});
