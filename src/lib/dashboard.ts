import { startOfWeek } from './calendar';

export function workoutsThisWeek(workoutTimes: readonly number[], now: number): number {
  const week = startOfWeek(now);
  return workoutTimes.filter((time) => startOfWeek(time) === week).length;
}

/**
 * The routine to suggest next: one never trained, otherwise the one trained
 * longest ago, which rotates a split (Torso → Pierna → Torso…) by itself.
 */
export function nextRoutine<R extends { id: string; createdAt: number }>(
  routines: readonly R[],
  workouts: readonly { routineId?: string | undefined; startedAt: number }[],
): R | undefined {
  const lastDone = new Map<string, number>();
  for (const { routineId, startedAt } of workouts) {
    if (routineId === undefined) continue;
    lastDone.set(routineId, Math.max(lastDone.get(routineId) ?? 0, startedAt));
  }
  return [...routines].sort(
    (a, b) => (lastDone.get(a.id) ?? 0) - (lastDone.get(b.id) ?? 0) || a.createdAt - b.createdAt,
  )[0];
}
