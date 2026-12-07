import { slugify } from '@/lib/text';
import { systemClock, type Clock } from '../clock';
import type { GymLogDB } from '../database';
import type { Exercise } from '../types';
import { SEED_EXERCISES, type SeedExercise } from './exercises';

/** Deterministic id so reimports or a future sync never duplicate built-in exercises. */
export const seedExerciseId = (name: string): string => `seed-${slugify(name)}`;

/** Id of a catalogue entry: its fixed id, or the one derived from its name. */
export const seedIdOf = (exercise: SeedExercise): string =>
  exercise.id ?? seedExerciseId(exercise.name);

/**
 * Inserts the built-in exercises that are not in the database yet and applies
 * catalogue renames to the existing ones. Idempotent: a user who deletes a
 * built-in exercise will not see it come back.
 *
 * @returns how many exercises were inserted.
 */
export async function seedExercises(
  db: GymLogDB,
  clock: Clock = systemClock,
  catalogue: readonly SeedExercise[] = SEED_EXERCISES,
): Promise<number> {
  return db.transaction('rw', db.exercises, async () => {
    const ids = catalogue.map(seedIdOf);
    const existing = await db.exercises.bulkGet(ids);

    const now = clock();
    const missing: Exercise[] = catalogue
      .filter((_, index) => existing[index] === undefined)
      .map((exercise) => ({
        ...exercise,
        id: seedIdOf(exercise),
        isCustom: false,
        createdAt: now,
        updatedAt: now,
      }));

    // A built-in entry renamed in the catalogue (e.g. a clearer name).
    const renamed = catalogue.flatMap((exercise, index) => {
      const row = existing[index];
      return row && !row.isCustom && row.deletedAt === undefined && row.name !== exercise.name
        ? [{ key: row.id, changes: { name: exercise.name, updatedAt: now } }]
        : [];
    });

    await db.exercises.bulkAdd(missing);
    await db.exercises.bulkUpdate(renamed);
    return missing.length;
  });
}
