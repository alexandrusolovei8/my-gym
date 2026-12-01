import Dexie, { type Table } from 'dexie';
import type { Exercise, Routine, UUID, Workout, WorkoutSet } from './types';

export const DEFAULT_DB_NAME = 'gymlog';

/**
 * IndexedDB database. Every schema change must add a new `this.version(n)`
 * block (never edit a published one) so existing installs migrate safely.
 */
export class GymLogDB extends Dexie {
  declare exercises: Table<Exercise, UUID>;
  declare routines: Table<Routine, UUID>;
  declare workouts: Table<Workout, UUID>;
  declare sets: Table<WorkoutSet, UUID>;

  constructor(name: string = DEFAULT_DB_NAME) {
    super(name);

    // Only indexed fields are listed; the rest of each object is stored as is.
    this.version(1).stores({
      exercises: 'id, name, muscleGroup, equipment, isCustom, updatedAt',
      routines: 'id, name, updatedAt',
      workouts: 'id, startedAt, routineId, updatedAt',
      sets: 'id, workoutId, exerciseId, [workoutId+order], updatedAt',
    });
  }
}
