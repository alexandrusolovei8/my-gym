import Dexie, { type Table } from 'dexie';
import { stepValue } from '@/lib/math';
import type { Clock } from '../clock';
import { EntityNotFoundError } from '../errors';
import type { UUID, Workout, WorkoutSet } from '../types';
import { isActive, Repository } from './Repository';

export interface LastSessionOptions {
  /** Workout to ignore, typically the one in progress. */
  excludeWorkoutId?: UUID;
}

export interface LastSession {
  workout: Workout;
  /** Completed sets of the exercise in that workout, in order. */
  sets: WorkoutSet[];
}

export class WorkoutSetRepository extends Repository<WorkoutSet> {
  constructor(
    table: Table<WorkoutSet, UUID>,
    private readonly workouts: Table<Workout, UUID>,
    clock?: Clock,
  ) {
    super(table, 'WorkoutSet', clock);
  }

  /**
   * Adds `delta` to a numeric field reading the stored value inside a
   * transaction, so fast repeated taps never overwrite each other.
   */
  async increment(
    id: UUID,
    field: 'weightKg' | 'reps',
    delta: number,
    min = 0,
  ): Promise<WorkoutSet> {
    return this.table.db.transaction('rw', this.table, async () => {
      const current = await this.getById(id);
      if (!current) {
        throw new EntityNotFoundError('WorkoutSet', id);
      }
      return this.update(id, { [field]: stepValue(current[field], delta, min) });
    });
  }

  /** Active sets of several workouts in a single query (for history lists). */
  async listByWorkouts(workoutIds: readonly UUID[]): Promise<WorkoutSet[]> {
    if (workoutIds.length === 0) return [];
    return this.table
      .where('workoutId')
      .anyOf([...workoutIds])
      .filter(isActive)
      .toArray();
  }

  /** Active sets of an exercise across all workouts. */
  async listByExercise(exerciseId: UUID): Promise<WorkoutSet[]> {
    return this.table.where('exerciseId').equals(exerciseId).filter(isActive).toArray();
  }

  /** Active sets of a workout ordered by `order`. */
  async listByWorkout(workoutId: UUID): Promise<WorkoutSet[]> {
    return this.table
      .where('[workoutId+order]')
      .between([workoutId, Dexie.minKey], [workoutId, Dexie.maxKey])
      .filter(isActive)
      .toArray();
  }

  /**
   * Completed sets of an exercise in the most recent workout (by `startedAt`)
   * where it was performed. Used to show and prefill "last time" values.
   */
  async getLastSession(
    exerciseId: UUID,
    options: LastSessionOptions = {},
  ): Promise<LastSession | undefined> {
    return this.table.db.transaction('r', this.table, this.workouts, async () => {
      const sets = await this.table
        .where('exerciseId')
        .equals(exerciseId)
        .filter(
          (set) => isActive(set) && set.completed && set.workoutId !== options.excludeWorkoutId,
        )
        .toArray();

      const workoutIds = [...new Set(sets.map((set) => set.workoutId))];
      const workouts = await this.workouts.bulkGet(workoutIds);

      let latest: Workout | undefined;
      for (const workout of workouts) {
        if (workout && isActive(workout) && (!latest || workout.startedAt > latest.startedAt)) {
          latest = workout;
        }
      }
      if (!latest) {
        return undefined;
      }

      const latestId = latest.id;
      return {
        workout: latest,
        sets: sets.filter((set) => set.workoutId === latestId).sort((a, b) => a.order - b.order),
      };
    });
  }
}
