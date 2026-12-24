import { slugify } from '@/lib/text';
import type { Exercise } from '../types';
import { SEED_EXERCISES, type SeedExercise } from './exercises';

/** Deterministic id so reimports or a future sync never duplicate built-in exercises. */
export const seedExerciseId = (name: string): string => `seed-${slugify(name)}`;

/** Id of a catalogue entry: its fixed id, or the one derived from its name. */
export const seedIdOf = (exercise: SeedExercise): string =>
  exercise.id ?? seedExerciseId(exercise.name);

/** Whether a row still holds exactly what the catalogue ships (nothing the user chose). */
function matchesCatalogue(row: Exercise, entry: SeedExercise): boolean {
  return (
    row.deletedAt === undefined &&
    row.name === entry.name &&
    row.muscleGroup === entry.muscleGroup &&
    row.equipment === entry.equipment &&
    (row.measure ?? 'reps') === (entry.measure ?? 'reps') &&
    row.restSeconds === undefined &&
    row.notes === undefined
  );
}

/**
 * Built-in rows are stamped `createdAt = updatedAt = 0`, so any edit made by the
 * user (on any device) is newer than an untouched default when backups are merged.
 *
 * Older versions stamped them with the install time. This converts such a row
 * once (`createdAt > 0` marks it): untouched defaults drop to 0, edited rows
 * keep their `updatedAt`. Returns the same object when nothing has to change.
 */
export function normalizeBuiltInExercise(
  row: Exercise,
  catalogue: ReadonlyMap<string, SeedExercise> = CATALOGUE_BY_ID,
): Exercise {
  const entry = catalogue.get(row.id);
  if (!entry || row.isCustom || row.createdAt === 0) return row;
  const untouched = row.updatedAt === row.createdAt || matchesCatalogue(row, entry);
  return { ...row, createdAt: 0, updatedAt: untouched ? 0 : row.updatedAt };
}

export const catalogueById = (
  catalogue: readonly SeedExercise[],
): ReadonlyMap<string, SeedExercise> => new Map(catalogue.map((e) => [seedIdOf(e), e]));

const CATALOGUE_BY_ID = catalogueById(SEED_EXERCISES);
