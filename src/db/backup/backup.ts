import { toDisplayWeight, type WeightUnit } from '@/lib/units';
import type { Table } from 'dexie';
import { dayKey } from '@/lib/calendar';
import { CSV_DIALECTS, toCsv, type CsvFormat } from '@/lib/csv';
import { formatWorkoutDate } from '@/lib/dates';
import { groupSetsByExercise } from '@/lib/groupSets';
import { estimateOneRepMax } from '@/lib/oneRepMax';
import type { GymLogDB } from '../database';
import { normalizeBuiltInExercise } from '../seed/builtInExercises';
import type { BaseEntity, Exercise, Routine, Workout, WorkoutSet } from '../types';
import {
  BACKUP_APP,
  BACKUP_SCHEMA_VERSION,
  backupSchema,
  describeIssues,
  type Backup,
} from './schema';

/** Full copy of the database, soft-deleted rows included (they matter for a future sync). */
export async function createBackup(db: GymLogDB, now = Date.now()): Promise<Backup> {
  const [exercises, routines, workouts, sets] = await Promise.all([
    db.exercises.toArray(),
    db.routines.toArray(),
    db.workouts.toArray(),
    db.sets.toArray(),
  ]);
  return {
    app: BACKUP_APP,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now,
    data: { exercises, routines, workouts, sets },
  };
}

export function serializeBackup(backup: Backup): string {
  return `${JSON.stringify(backup, null, 2)}\n`;
}

export interface BackupSummary {
  workouts: number;
  sets: number;
  routines: number;
  customExercises: number;
}

export type ParseResult =
  { ok: true; backup: Backup; summary: BackupSummary } | { ok: false; error: string };

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** Validates an uploaded file. Never throws: returns a user-facing message instead. */
export function parseBackup(text: string): ParseResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, error: 'El archivo no es un JSON válido.' };
  }

  if (!isRecord(json) || json.app !== BACKUP_APP) {
    return { ok: false, error: 'Este archivo no es una copia de seguridad de GymLog.' };
  }
  if (json.schemaVersion !== BACKUP_SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Versión de copia no soportada (${String(json.schemaVersion)}). Actualiza la app.`,
    };
  }

  const result = backupSchema.safeParse(json);
  if (!result.success) {
    return {
      ok: false,
      error: `El archivo tiene datos no válidos:\n${describeIssues(result.error)}`,
    };
  }
  return { ok: true, backup: result.data, summary: summarizeBackup(result.data) };
}

/** What a backup contains, counting only active (not deleted) data. */
export function summarizeBackup(backup: Backup): BackupSummary {
  const active = <T extends { deletedAt?: number }>(rows: readonly T[]) =>
    rows.filter((row) => row.deletedAt === undefined);
  const workouts = active(backup.data.workouts).filter((w) => w.endedAt !== undefined);
  const workoutIds = new Set(workouts.map((w) => w.id));
  return {
    workouts: workouts.length,
    sets: active(backup.data.sets).filter((s) => workoutIds.has(s.workoutId)).length,
    routines: active(backup.data.routines).length,
    customExercises: active(backup.data.exercises).filter((e) => e.isCustom).length,
  };
}

export interface MergeCounts {
  added: number;
  updated: number;
  unchanged: number;
}

export type ImportResult = Record<keyof Backup['data'], MergeCounts>;

/** Upserts rows: new ids are added, existing ones replaced only if the incoming `updatedAt` is newer. */
async function mergeTable<T extends BaseEntity>(
  table: Table<T, string>,
  incoming: readonly T[],
): Promise<MergeCounts> {
  const existing = await table.bulkGet(incoming.map((row) => row.id));
  const counts: MergeCounts = { added: 0, updated: 0, unchanged: 0 };
  const toPut: T[] = [];
  incoming.forEach((row, index) => {
    const current = existing[index];
    if (!current) {
      counts.added++;
      toPut.push(row);
    } else if (row.updatedAt > current.updatedAt) {
      counts.updated++;
      toPut.push(row);
    } else {
      counts.unchanged++;
    }
  });
  await table.bulkPut(toPut);
  return counts;
}

/**
 * Merges a validated backup into the database in one transaction
 * (last write wins by `updatedAt`). Importing the same file twice changes nothing.
 * Built-in exercises from old backups are re-stamped first, so an untouched
 * default never overwrites an edit (see `normalizeBuiltInExercise`).
 */
export async function importBackup(db: GymLogDB, backup: Backup): Promise<ImportResult> {
  return db.transaction('rw', [db.exercises, db.routines, db.workouts, db.sets], async () => ({
    exercises: await mergeTable<Exercise>(
      db.exercises,
      backup.data.exercises.map((exercise) => normalizeBuiltInExercise(exercise)),
    ),
    routines: await mergeTable<Routine>(db.routines, backup.data.routines),
    workouts: await mergeTable<Workout>(db.workouts, backup.data.workouts),
    sets: await mergeTable<WorkoutSet>(db.sets, backup.data.sets),
  }));
}

export const setsCsvHeader = (unit: WeightUnit) =>
  [
    'fecha',
    'entrenamiento_id',
    'ejercicio',
    'grupo_muscular',
    'serie',
    `peso_${unit}`,
    'reps',
    'segundos',
    'rpe',
    'tipo',
    'completada',
    `1rm_estimado_${unit}`,
  ] as const;

/**
 * One row per set of every finished workout, oldest first. Weights in the
 * chosen unit (column names say which); separator and decimal mark follow `format`.
 */
export async function exportSetsCsv(
  db: GymLogDB,
  unit: WeightUnit = 'kg',
  format: CsvFormat = 'excel-es',
): Promise<string> {
  const [workouts, sets, exercises] = await Promise.all([
    db.workouts.toArray(),
    db.sets.toArray(),
    db.exercises.toArray(),
  ]);
  const exerciseById = new Map(exercises.map((e) => [e.id, e]));
  const isTimed = (exerciseId: string) => exerciseById.get(exerciseId)?.measure === 'time';
  const finished = workouts
    .filter((w) => w.deletedAt === undefined && w.endedAt !== undefined)
    .sort((a, b) => a.startedAt - b.startedAt);
  const activeSets = sets.filter((s) => s.deletedAt === undefined);

  const rows = finished.flatMap((workout) =>
    groupSetsByExercise(
      activeSets.filter((s) => s.workoutId === workout.id),
      workout.exerciseOrder,
    ).flatMap((group) =>
      group.sets.map((set, index) => {
        const exercise = exerciseById.get(set.exerciseId);
        return [
          `${dayKey(workout.startedAt)} ${formatWorkoutDate(workout.startedAt).slice(-5)}`,
          workout.id,
          exercise?.name ?? set.exerciseId,
          exercise?.muscleGroup ?? '',
          index + 1,
          toDisplayWeight(set.weightKg, unit),
          isTimed(set.exerciseId) ? '' : set.reps,
          isTimed(set.exerciseId) ? set.reps : '',
          set.rpe,
          set.type,
          set.completed,
          isTimed(set.exerciseId)
            ? ''
            : toDisplayWeight(estimateOneRepMax(set.weightKg, set.reps), unit),
        ];
      }),
    ),
  );
  return toCsv(setsCsvHeader(unit), rows, CSV_DIALECTS[format]);
}
