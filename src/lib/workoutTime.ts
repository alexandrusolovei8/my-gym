/** The timing fields of a workout (see `Workout`). */
export interface WorkoutTiming {
  startedAt: number;
  endedAt?: number | undefined;
  /** Start of the current pause, while paused. */
  pausedAt?: number | undefined;
  /** Total length of the pauses already finished. */
  pausedMs?: number | undefined;
}

export const isPaused = (workout: WorkoutTiming): boolean =>
  workout.pausedAt !== undefined && workout.endedAt === undefined;

/** Time spent paused, including the pause in progress. */
export function totalPausedMs(workout: WorkoutTiming, now: number): number {
  const end = workout.endedAt ?? now;
  const open = workout.pausedAt === undefined ? 0 : Math.max(0, end - workout.pausedAt);
  return (workout.pausedMs ?? 0) + open;
}

/**
 * Training time: from start to end (or `now` while in progress) minus pauses.
 * While paused it stays frozen.
 */
export function activeDurationMs(workout: WorkoutTiming, now: number): number {
  const end = workout.endedAt ?? now;
  return Math.max(0, end - workout.startedAt - totalPausedMs(workout, now));
}
