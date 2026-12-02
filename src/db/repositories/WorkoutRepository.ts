import type { Workout } from '../types';
import { isActive, Repository } from './Repository';

export class WorkoutRepository extends Repository<Workout> {
  /** Active workouts, most recent first. */
  async listRecent(limit?: number): Promise<Workout[]> {
    let collection = this.table.orderBy('startedAt').reverse().filter(isActive);
    if (limit !== undefined) {
      collection = collection.limit(limit);
    }
    return collection.toArray();
  }

  /** Finished, active workouts, most recent first. */
  async listFinished(): Promise<Workout[]> {
    return this.table
      .orderBy('startedAt')
      .reverse()
      .filter((workout) => isActive(workout) && workout.endedAt !== undefined)
      .toArray();
  }

  /** The workout that has been started but not finished, if any. */
  async getInProgress(): Promise<Workout | undefined> {
    return this.table
      .orderBy('startedAt')
      .reverse()
      .filter((workout) => isActive(workout) && workout.endedAt === undefined)
      .first();
  }
}
