import { backupSchema } from '@/db/backup/schema';
import { createWorkoutActions } from '@/features/workout/workoutActions';
import { weeklyStreak } from '@/lib/calendar';
import { createTestDb } from '@/tests/db';
import { seedExercises } from '../seed/seedExercises';
import { generateDemoBackup, hasDemoData, loadDemoData, removeDemoData } from './demo';

const NOW = new Date(2026, 11, 7, 12).getTime();

describe('demo data', () => {
  let ctx: ReturnType<typeof createTestDb>;

  beforeEach(async () => {
    ctx = createTestDb(NOW);
    await seedExercises(ctx.db);
  });

  afterEach(async () => {
    await ctx.dispose();
  });

  it('generates a valid, deterministic backup of about 16 weeks', () => {
    const demo = generateDemoBackup(NOW);
    expect(backupSchema.safeParse(demo).success).toBe(true);
    expect(generateDemoBackup(NOW)).toEqual(demo);

    const { workouts, sets, routines } = demo.data;
    expect(routines.map((r) => r.name)).toEqual(['Torso', 'Pierna']);
    expect(workouts.length).toBeGreaterThan(35);
    expect(workouts.every((w) => w.endedAt !== undefined && w.endedAt < NOW)).toBe(true);
    expect(sets.every((s) => s.id.startsWith('demo-') && s.reps > 0)).toBe(true);
    // At least one session every week, so the streak looks like real use.
    expect(
      weeklyStreak(
        workouts.map((w) => w.startedAt),
        NOW,
      ),
    ).toBeGreaterThanOrEqual(15);
  });

  it('shows off bodyweight and timed exercises, warm-ups, RPE and weigh-ins', async () => {
    const { workouts, sets } = generateDemoBackup(NOW).data;
    const of = (id: string) => sets.filter((s) => s.exerciseId === id);

    expect(of('seed-dominadas').length).toBeGreaterThan(20);
    expect(of('seed-dominadas').every((s) => s.weightKg === 0)).toBe(true);
    expect((await ctx.repos.exercises.getById('seed-plancha'))?.measure).toBe('time');
    expect(of('seed-plancha').length).toBeGreaterThan(20);
    expect(sets.some((s) => s.type === 'warmup')).toBe(true);
    expect(sets.some((s) => s.rpe !== undefined)).toBe(true);
    expect(workouts.filter((w) => w.bodyweightKg !== undefined).length).toBeGreaterThan(10);
  });

  it('only references built-in exercises', async () => {
    const ids = new Set((await ctx.db.exercises.toArray()).map((e) => e.id));
    const { sets } = generateDemoBackup(NOW).data;
    expect(sets.filter((s) => !ids.has(s.exerciseId))).toEqual([]);
  });

  it('loads and removes the demo without touching real data', async () => {
    const actions = createWorkoutActions(ctx.repos);
    const real = await actions.startWorkout();
    await actions.addExercise(real.id, 'seed-press-de-banca');
    await actions.finishWorkout(real.id, { discardIncomplete: false });

    expect(await hasDemoData(ctx.db)).toBe(false);
    await loadDemoData(ctx.db, NOW);
    expect(await hasDemoData(ctx.db)).toBe(true);

    // A set added by hand to a demo workout goes away with it.
    const [demoWorkout] = await ctx.db.workouts.where('id').startsWith('demo-').toArray();
    if (!demoWorkout) throw new Error('expected a demo workout');
    await actions.addSet(demoWorkout.id, 'seed-press-de-banca');

    await removeDemoData(ctx.db);
    expect(await hasDemoData(ctx.db)).toBe(false);
    expect(await ctx.db.routines.count()).toBe(0);
    expect((await ctx.db.workouts.toArray()).map((w) => w.id)).toEqual([real.id]);
    expect((await ctx.db.sets.toArray()).every((s) => s.workoutId === real.id)).toBe(true);
    expect(await ctx.db.sets.count()).toBe(1);
  });
});
