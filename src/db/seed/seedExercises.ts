import type { GymLogDB } from '../database';
import type { Exercise } from '../types';
import { catalogueById, normalizeBuiltInExercise, seedIdOf } from './builtInExercises';
import { SEED_EXERCISES, type SeedExercise } from './exercises';

export { seedExerciseId, seedIdOf } from './builtInExercises';

/**
 * Inserts the built-in exercises that are not in the database yet and applies
 * catalogue renames to the existing ones. Idempotent: a user who deletes a
 * built-in exercise will not see it come back.
 *
 * Built-in rows are written with `updatedAt: 0` and catalogue changes never bump
 * it, so importing a backup never loses the user's edits to a default seed.
 *
 * @returns how many exercises were inserted.
 */
export async function seedExercises(
  db: GymLogDB,
  catalogue: readonly SeedExercise[] = SEED_EXERCISES,
): Promise<number> {
  return db.transaction('rw', db.exercises, async () => {
    const existing = await db.exercises.bulkGet(catalogue.map(seedIdOf));
    const byId = catalogueById(catalogue);

    const missing: Exercise[] = catalogue
      .filter((_, index) => existing[index] === undefined)
      .map((exercise) => ({
        ...exercise,
        id: seedIdOf(exercise),
        isCustom: false,
        createdAt: 0,
        updatedAt: 0,
      }));

    // Built-in entries changed in the catalogue: a clearer name, or holds that
    // are now logged in seconds. A measure the user chose is never overridden.
    const changed = catalogue.flatMap((exercise, index) => {
      const row = existing[index];
      if (!row || row.isCustom) return [];
      let next = row;
      if (row.deletedAt === undefined) {
        const rename = row.name !== exercise.name;
        const addMeasure = row.measure === undefined && exercise.measure !== undefined;
        if (rename || addMeasure) {
          next = {
            ...row,
            name: exercise.name,
            ...(addMeasure && { measure: exercise.measure }),
          };
        }
      }
      next = normalizeBuiltInExercise(next, byId);
      return next === row ? [] : [next];
    });

    await db.exercises.bulkAdd(missing);
    await db.exercises.bulkPut(changed);
    return missing.length;
  });
}
