import { createWorkoutActions } from '@/features/workout/workoutActions';
import { createTestDb } from '@/tests/db';
import { seedExercises } from '../seed/seedExercises';
import { createBackup, exportSetsCsv, importBackup, parseBackup, serializeBackup } from './backup';

type Ctx = ReturnType<typeof createTestDb>;

const CRLF = String.fromCharCode(13, 10);

/** A finished bench workout (2 sets) plus a routine and a custom exercise. */
async function seedData(ctx: Ctx) {
  await seedExercises(ctx.db);
  const actions = createWorkoutActions(ctx.repos);
  const workout = await actions.startWorkout();
  await actions.addExercise(workout.id, 'seed-press-de-banca');
  const [first] = await ctx.repos.sets.listByWorkout(workout.id);
  if (!first) throw new Error('expected a set');
  await actions.updateSet(first.id, { weightKg: 60, reps: 8, completed: true });
  const second = await actions.addSet(workout.id, 'seed-press-de-banca');
  await actions.updateSet(second.id, { weightKg: 62.5, reps: 6 });
  await actions.finishWorkout(workout.id, { discardIncomplete: false });
  await ctx.repos.routines.create({ name: 'Torso, "A"', items: [] });
  await actions.createCustomExercise('Press landmine');
  return { workout };
}

const allRows = async (ctx: Ctx) => ({
  exercises: await ctx.db.exercises.orderBy('id').toArray(),
  routines: await ctx.db.routines.orderBy('id').toArray(),
  workouts: await ctx.db.workouts.orderBy('id').toArray(),
  sets: await ctx.db.sets.orderBy('id').toArray(),
});

describe('backup', () => {
  let source: Ctx;
  let target: Ctx;

  beforeEach(() => {
    source = createTestDb(1_700_000_000_000);
    // The target device's clock is later than every row of the source.
    target = createTestDb(1_800_000_000_000);
  });

  afterEach(async () => {
    await source.dispose();
    await target.dispose();
  });

  it('round-trips: export, import into an empty database, identical data', async () => {
    await seedData(source);
    const text = serializeBackup(await createBackup(source.db, 123));

    const parsed = parseBackup(text);
    if (!parsed.ok) throw new Error(parsed.error);
    expect(parsed.summary).toEqual({ workouts: 1, sets: 2, routines: 1, customExercises: 1 });

    const result = await importBackup(target.db, parsed.backup);
    expect(result.sets).toEqual({ added: 2, updated: 0, unchanged: 0 });
    expect(await allRows(target)).toEqual(await allRows(source));
  });

  it('is idempotent and keeps the newest version of each row', async () => {
    await seedData(source);
    const backup = await createBackup(source.db);
    await importBackup(target.db, backup);

    // Edit a set in the target after the export: the old backup must not undo it.
    const [set] = await target.db.sets.toArray();
    if (!set) throw new Error('expected a set');
    await target.repos.sets.update(set.id, { reps: 99 });

    const again = await importBackup(target.db, backup);
    expect(again.sets).toEqual({ added: 0, updated: 0, unchanged: 2 });
    expect((await target.db.sets.get(set.id))?.reps).toBe(99);

    // A newer backup does win.
    const newer = await createBackup(source.db);
    newer.data.sets = newer.data.sets.map((s) =>
      s.id === set.id ? { ...s, reps: 3, updatedAt: 1_900_000_000_000 } : s,
    );
    await importBackup(target.db, newer);
    expect((await target.db.sets.get(set.id))?.reps).toBe(3);
  });

  it('rejects files that are not GymLog backups with clear messages', () => {
    expect(parseBackup('not json')).toEqual({
      ok: false,
      error: 'El archivo no es un JSON válido.',
    });
    expect(parseBackup('{"foo":1}')).toMatchObject({
      ok: false,
      error: 'Este archivo no es una copia de seguridad de GymLog.',
    });
    expect(parseBackup('{"app":"gymlog","schemaVersion":99}')).toMatchObject({
      ok: false,
      error: expect.stringContaining('Versión de copia no soportada (99)') as unknown,
    });
  });

  it('points at the invalid field', async () => {
    await seedData(source);
    const backup = JSON.parse(serializeBackup(await createBackup(source.db))) as {
      data: { sets: Record<string, unknown>[] };
    };
    const firstSet = backup.data.sets[0];
    if (!firstSet) throw new Error('expected a set');
    firstSet.reps = -1;

    const parsed = parseBackup(JSON.stringify(backup));
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.error).toMatch(/data\.sets\[0\]\.reps/);
  });

  it('keeps edits to built-in exercises when restoring on a fresh install', async () => {
    await seedData(source);
    await source.repos.exercises.update('seed-press-de-banca', {
      muscleGroup: 'triceps',
      restSeconds: 180,
    });
    await source.repos.exercises.update('seed-plancha', { measure: 'reps' });
    await source.repos.exercises.softDelete('seed-flexiones');
    const parsed = parseBackup(serializeBackup(await createBackup(source.db)));
    if (!parsed.ok) throw new Error(parsed.error);

    // The new phone seeds its catalogue long after those edits were made.
    await seedExercises(target.db);
    const result = await importBackup(target.db, parsed.backup);

    expect(result.exercises).toMatchObject({ added: 1, updated: 3 });
    expect(await target.repos.exercises.getById('seed-press-de-banca')).toMatchObject({
      muscleGroup: 'triceps',
      restSeconds: 180,
    });
    expect((await target.repos.exercises.getById('seed-plancha'))?.measure).toBe('reps');
    expect(await target.repos.exercises.getById('seed-flexiones')).toBeUndefined();

    // And the next app start does not undo any of it.
    await seedExercises(target.db);
    expect(await allRows(target)).toEqual(await allRows(source));
  });

  it('does not let untouched defaults from an old backup overwrite an edit', async () => {
    await seedExercises(target.db);
    await target.repos.exercises.update('seed-press-de-banca', { muscleGroup: 'triceps' });
    const backup = await createBackup(target.db);
    // Old versions stamped built-ins with their install time (here: after the edit).
    backup.data.exercises = backup.data.exercises.map((e) => ({
      ...e,
      muscleGroup: e.id === 'seed-press-de-banca' ? ('chest' as const) : e.muscleGroup,
      createdAt: 1_900_000_000_000,
      updatedAt: 1_900_000_000_000,
    }));

    await importBackup(target.db, backup);

    expect((await target.db.exercises.get('seed-press-de-banca'))?.muscleGroup).toBe('triceps');
  });

  it('exports the sets of finished workouts as CSV', async () => {
    await seedData(source);
    const csv = await exportSetsCsv(source.db, 'kg', 'standard');
    expect(csv.charCodeAt(0)).toBe(0xfeff); // BOM for Excel
    const lines = csv.slice(1).trimEnd().split(CRLF);

    expect(lines[0]).toBe(
      'fecha,entrenamiento_id,ejercicio,grupo_muscular,serie,peso_kg,reps,segundos,rpe,tipo,completada,1rm_estimado_kg',
    );
    expect(lines).toHaveLength(3);
    expect(lines[1]).toMatch(/,Press de banca,chest,1,60,8,,,normal,true,76$/);
    expect(lines[2]).toMatch(/,Press de banca,chest,2,62.5,6,,,normal,false,75$/);
    expect(lines[1]).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2},/);
  });

  it('exports for Spanish Excel by default: ";" and decimal comma', async () => {
    await seedData(source);
    const lines = (await exportSetsCsv(source.db)).slice(1).trimEnd().split(CRLF);
    expect(lines[0]).toContain(';peso_kg;reps;');
    expect(lines[2]).toMatch(/;Press de banca;chest;2;62,5;6;;;normal;false;75$/);
  });

  it('exports the CSV in pounds when asked', async () => {
    await seedData(source);
    const csv = await exportSetsCsv(source.db, 'lb', 'standard');
    const lines = csv.slice(1).trimEnd().split(CRLF);
    expect(lines[0]).toContain(',peso_lb,');
    expect(lines[0]).toMatch(/,1rm_estimado_lb$/);
    expect(lines[1]).toMatch(/,Press de banca,chest,1,132.25,8,,,normal,true,167.5$/);
  });
});
