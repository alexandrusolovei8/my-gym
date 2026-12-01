import { slugify } from '@/lib/text';
import { systemClock, type Clock } from '../clock';
import type { GymLogDB } from '../database';
import type { Exercise } from '../types';
import { SEED_EXERCISES, type SeedExercise } from './exercises';

/** Deterministic id so reimports or a future sync never duplicate built-in exercises. */
export const seedExerciseId = (name: string): string => `seed-${slugify(name)}`;

/**
 * Inserts the built-in exercises that are not in the database yet.
 * Idempotent: existing rows (including soft-deleted ones) are never touched,
 * so a user who deletes a built-in exercise will not see it come back.
 *
 * @returns how many exercises were inserted.
 */
export async function seedExercises(
  db: GymLogDB,
  clock: Clock = systemClock,
  catalogue: readonly SeedExercise[] = SEED_EXERCISES,
): Promise<number> {
  return db.transaction('rw', db.exercises, async () => {
    const ids = catalogue.map((exercise) => seedExerciseId(exercise.name));
    const existing = await db.exercises.bulkGet(ids);

    const now = clock();
    const missing: Exercise[] = catalogue
      .filter((_, index) => existing[index] === undefined)
      .map((exercise) => ({
        ...exercise,
        id: seedExerciseId(exercise.name),
        isCustom: false,
        createdAt: now,
        updatedAt: now,
      }));

    await db.exercises.bulkAdd(missing);
    return missing.length;
  });
}
