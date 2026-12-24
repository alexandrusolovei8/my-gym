export type UUID = string;

export const MUSCLE_GROUPS = [
  'chest',
  'back',
  'shoulders',
  'biceps',
  'triceps',
  'quads',
  'hamstrings',
  'glutes',
  'calves',
  'core',
  'plyometrics',
  'other',
] as const;
export type MuscleGroup = (typeof MUSCLE_GROUPS)[number];

export function isMuscleGroup(value: string): value is MuscleGroup {
  return (MUSCLE_GROUPS as readonly string[]).includes(value);
}

export const EQUIPMENT = [
  'barbell',
  'dumbbell',
  'machine',
  'cable',
  'bodyweight',
  'other',
] as const;
export type Equipment = (typeof EQUIPMENT)[number];

export const SET_TYPES = ['normal', 'warmup', 'dropset', 'failure'] as const;
export type SetType = (typeof SET_TYPES)[number];

/** Fields shared by every persisted entity. Designed for a future cloud sync. */
export interface BaseEntity {
  id: UUID;
  /** Epoch milliseconds. */
  createdAt: number;
  /** Epoch milliseconds. Bumped on every write. */
  updatedAt: number;
  /** Epoch milliseconds. Present only when the entity is soft-deleted. */
  deletedAt?: number;
}

export const SET_MEASURES = ['reps', 'time'] as const;
/** What a set's `reps` counts: repetitions, or seconds held (isometrics). */
export type SetMeasure = (typeof SET_MEASURES)[number];

export interface Exercise extends BaseEntity {
  name: string;
  muscleGroup: MuscleGroup;
  equipment: Equipment;
  isCustom: boolean;
  /** Missing means `reps`. With `time`, each set's `reps` holds seconds. */
  measure?: SetMeasure;
  /** Rest after each set in seconds (0 = no timer). Missing means the default from Settings. */
  restSeconds?: number;
  notes?: string;
}

export interface RoutineItem {
  exerciseId: UUID;
  order: number;
  targetSets?: number;
  /** Free text such as "8-12". */
  targetReps?: string;
}

export interface Routine extends BaseEntity {
  name: string;
  items: RoutineItem[];
}

export interface Workout extends BaseEntity {
  routineId?: UUID;
  startedAt: number;
  endedAt?: number;
  /** Start of the current pause, while the workout is paused. */
  pausedAt?: number;
  /** Total length of finished pauses; not counted as training time. */
  pausedMs?: number;
  /** Exercise ids in the order the user arranged them (see `groupSetsByExercise`). */
  exerciseOrder?: UUID[];
  notes?: string;
  bodyweightKg?: number;
}

export interface WorkoutSet extends BaseEntity {
  workoutId: UUID;
  exerciseId: UUID;
  order: number;
  /** Always stored in kilograms; convert only for display. */
  weightKg: number;
  reps: number;
  rpe?: number;
  type: SetType;
  completed: boolean;
}
