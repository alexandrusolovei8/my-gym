import * as z from 'zod/mini';
import { es } from 'zod/locales';
import { EQUIPMENT, MUSCLE_GROUPS, SET_MEASURES, SET_TYPES } from '../types';

// Validation messages in Spanish, like the rest of the UI.
z.config(es());

export const BACKUP_APP = 'gymlog';
export const BACKUP_SCHEMA_VERSION = 1;

const id = z.string().check(z.minLength(1));
const timestamp = z.int().check(z.gte(0));

const baseEntity = {
  id,
  createdAt: timestamp,
  updatedAt: timestamp,
  deletedAt: z.exactOptional(timestamp),
};

export const exerciseSchema = z.object({
  ...baseEntity,
  name: z.string().check(z.minLength(1)),
  muscleGroup: z.enum(MUSCLE_GROUPS),
  equipment: z.enum(EQUIPMENT),
  isCustom: z.boolean(),
  measure: z.exactOptional(z.enum(SET_MEASURES)),
  restSeconds: z.exactOptional(z.int().check(z.gte(0))),
  notes: z.exactOptional(z.string()),
});

export const routineSchema = z.object({
  ...baseEntity,
  name: z.string().check(z.minLength(1)),
  items: z.array(
    z.object({
      exerciseId: id,
      order: z.int().check(z.gte(0)),
      targetSets: z.exactOptional(z.int().check(z.gte(1))),
      targetReps: z.exactOptional(z.string()),
    }),
  ),
});

export const workoutSchema = z.object({
  ...baseEntity,
  routineId: z.exactOptional(id),
  startedAt: timestamp,
  endedAt: z.exactOptional(timestamp),
  pausedAt: z.exactOptional(timestamp),
  pausedMs: z.exactOptional(z.int().check(z.gte(0))),
  exerciseOrder: z.exactOptional(z.array(id)),
  notes: z.exactOptional(z.string()),
  bodyweightKg: z.exactOptional(z.number().check(z.gte(0))),
});

export const workoutSetSchema = z.object({
  ...baseEntity,
  workoutId: id,
  exerciseId: id,
  order: z.int().check(z.gte(0)),
  weightKg: z.number().check(z.gte(0)),
  reps: z.int().check(z.gte(0)),
  rpe: z.exactOptional(z.number().check(z.gte(1), z.lte(10))),
  type: z.enum(SET_TYPES),
  completed: z.boolean(),
});

/** Version 1 of the backup file (see docs/decisions/0004). */
export const backupSchema = z.object({
  app: z.literal(BACKUP_APP),
  schemaVersion: z.literal(BACKUP_SCHEMA_VERSION),
  exportedAt: timestamp,
  data: z.object({
    exercises: z.array(exerciseSchema),
    routines: z.array(routineSchema),
    workouts: z.array(workoutSchema),
    sets: z.array(workoutSetSchema),
  }),
});

export type Backup = z.infer<typeof backupSchema>;

/** "data.sets[3].reps: Demasiado pequeño…" for the first issues of an error. */
export function describeIssues(error: z.core.$ZodError, max = 3): string {
  return error.issues
    .slice(0, max)
    .map((issue) => {
      const path = issue.path
        .map((key, index) =>
          typeof key === 'number' ? `[${String(key)}]` : `${index === 0 ? '' : '.'}${String(key)}`,
        )
        .join('');
      return path ? `${path}: ${issue.message}` : issue.message;
    })
    .join('\n');
}
