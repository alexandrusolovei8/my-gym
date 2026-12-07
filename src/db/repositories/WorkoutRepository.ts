import { EntityNotFoundError } from '../errors';
import type { UUID, Workout } from '../types';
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

  /** Stops the workout clock. No-op if already paused. */
  async pause(id: UUID, now: number): Promise<Workout> {
    return this.modify(id, (current) => (current.pausedAt === undefined ? { pausedAt: now } : {}));
  }

  /** Restarts the clock, adding the pause to `pausedMs`. No-op if not paused. */
  async resume(id: UUID, now: number): Promise<Workout> {
    return this.table.db.transaction('rw', this.table, async () => {
      const current = await this.getById(id);
      if (!current) throw new EntityNotFoundError('Workout', id);
      const { pausedAt, ...rest } = current;
      if (pausedAt === undefined) return current;
      const next: Workout = {
        ...rest,
        pausedMs: (rest.pausedMs ?? 0) + Math.max(0, now - pausedAt),
        updatedAt: this.clock(),
      };
      await this.table.put(next);
      return next;
    });
  }
}
