import type { SetType } from '@/db/types';

export interface SetValues {
  weightKg: number;
  reps: number;
  /** Only for planned set types (warm-up, drop set) copied from the last session. */
  type?: SetType;
}

export const EMPTY_SET_VALUES: SetValues = { weightKg: 0, reps: 0 };

/**
 * Values for the next set of an exercise in the current workout.
 *
 * - Set N copies set N of the last session, when it exists (warm-ups and drop
 *   sets keep their type).
 * - Otherwise it copies the previous set of today.
 * - With no history at all it starts empty.
 */
export function suggestNextSet(
  lastSession: readonly SetValues[],
  currentSets: readonly SetValues[],
): SetValues {
  const planned = lastSession[currentSets.length];
  const source = planned ?? currentSets.at(-1) ?? lastSession.at(-1);
  if (!source) return { ...EMPTY_SET_VALUES };
  const type = planned?.type;
  return {
    weightKg: source.weightKg,
    reps: source.reps,
    ...((type === 'warmup' || type === 'dropset') && { type }),
  };
}
