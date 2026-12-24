import { dayKey } from './calendar';

export interface BodyweightEntry {
  workoutId: string;
  at: number;
  kg: number;
}

/**
 * Bodyweight history taken from the workouts that have one, oldest first.
 * With several on the same day, the latest workout wins.
 */
export function bodyweightEntries(
  workouts: readonly { id: string; startedAt: number; bodyweightKg?: number | undefined }[],
): BodyweightEntry[] {
  const byDay = new Map<string, BodyweightEntry>();
  for (const workout of [...workouts].sort((a, b) => a.startedAt - b.startedAt)) {
    if (workout.bodyweightKg === undefined || workout.bodyweightKg <= 0) continue;
    byDay.set(dayKey(workout.startedAt), {
      workoutId: workout.id,
      at: workout.startedAt,
      kg: workout.bodyweightKg,
    });
  }
  return [...byDay.values()];
}
