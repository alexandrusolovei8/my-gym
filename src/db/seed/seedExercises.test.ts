import { EQUIPMENT, MUSCLE_GROUPS } from '../types';
import { SEED_EXERCISES } from './exercises';
import { seedExercises, seedIdOf } from './seedExercises';
import { createTestDb } from '@/tests/db';

describe('seed catalogue', () => {
  it('has around 60 exercises with unique ids', () => {
    expect(SEED_EXERCISES.length).toBeGreaterThanOrEqual(55);
    const ids = SEED_EXERCISES.map(seedIdOf);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('covers every muscle group except "other" and uses valid equipment', () => {
    const groups = new Set(SEED_EXERCISES.map((e) => e.muscleGroup));
    for (const group of MUSCLE_GROUPS.filter((g) => g !== 'other')) {
      expect(groups).toContain(group);
    }
    for (const exercise of SEED_EXERCISES) {
      expect(EQUIPMENT).toContain(exercise.equipment);
    }
  });
});

describe('seedExercises', () => {
  let ctx: ReturnType<typeof createTestDb>;

  beforeEach(() => {
    ctx = createTestDb();
  });

  afterEach(async () => {
    await ctx.dispose();
  });

  it('loads the catalogue as built-in exercises with deterministic ids', async () => {
    const inserted = await seedExercises(ctx.db, ctx.clock);

    expect(inserted).toBe(SEED_EXERCISES.length);
    await expect(ctx.repos.exercises.count()).resolves.toBe(SEED_EXERCISES.length);

    const bench = await ctx.repos.exercises.getById('seed-press-de-banca');
    expect(bench).toMatchObject({ name: 'Press de banca', muscleGroup: 'chest', isCustom: false });
  });

  it('is idempotent', async () => {
    await seedExercises(ctx.db, ctx.clock);
    const before = await ctx.db.exercises.toArray();

    await expect(seedExercises(ctx.db, ctx.clock)).resolves.toBe(0);
    await expect(ctx.db.exercises.toArray()).resolves.toEqual(before);
  });

  it('does not bring back a built-in exercise the user deleted', async () => {
    await seedExercises(ctx.db, ctx.clock);
    await ctx.repos.exercises.softDelete('seed-press-de-banca');

    await seedExercises(ctx.db, ctx.clock);

    await expect(ctx.repos.exercises.getById('seed-press-de-banca')).resolves.toBeUndefined();
  });

  it('renames a built-in exercise in place, keeping its id and history', async () => {
    const old = [{ name: 'Buenos días', muscleGroup: 'hamstrings', equipment: 'barbell' }] as const;
    await seedExercises(ctx.db, ctx.clock, old);
    expect(await ctx.repos.exercises.getById('seed-buenos-dias')).toMatchObject({
      name: 'Buenos días',
    });

    await seedExercises(ctx.db, ctx.clock);

    const renamed = await ctx.repos.exercises.getById('seed-buenos-dias');
    expect(renamed?.name).toBe('Buenos días (good morning)');
    expect(renamed?.updatedAt).toBeGreaterThan(renamed?.createdAt ?? Infinity);
    await expect(seedExercises(ctx.db, ctx.clock)).resolves.toBe(0);
  });

  it('switches built-in holds to seconds once, keeping a measure the user chose', async () => {
    const old = [
      { name: 'Plancha', muscleGroup: 'core', equipment: 'bodyweight' },
      { name: 'Sentadilla isométrica en pared', muscleGroup: 'quads', equipment: 'bodyweight' },
    ] as const;
    await seedExercises(ctx.db, ctx.clock, old);
    await ctx.repos.exercises.update('seed-plancha', { measure: 'reps' });

    await seedExercises(ctx.db, ctx.clock);

    expect(
      (await ctx.repos.exercises.getById('seed-sentadilla-isometrica-en-pared'))?.measure,
    ).toBe('time');
    expect((await ctx.repos.exercises.getById('seed-plancha'))?.measure).toBe('reps');
  });

  it('adds only the missing entries when the catalogue grows', async () => {
    await seedExercises(ctx.db, ctx.clock, SEED_EXERCISES.slice(0, 10));
    await expect(seedExercises(ctx.db, ctx.clock)).resolves.toBe(SEED_EXERCISES.length - 10);
  });
});
