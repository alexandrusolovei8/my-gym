export interface SetValues {
  weightKg: number;
  reps: number;
}

export const EMPTY_SET_VALUES: SetValues = { weightKg: 0, reps: 0 };

/**
 * Values for the next set of an exercise in the current workout.
 *
 * - Set N copies set N of the last session, when it exists.
 * - Otherwise it copies the previous set of today.
 * - With no history at all it starts empty.
 */
export function suggestNextSet(
  lastSession: readonly SetValues[],
  currentSets: readonly SetValues[],
): SetValues {
  const index = currentSets.length;
  const source = lastSession[index] ?? currentSets.at(-1) ?? lastSession.at(-1);
  return source ? { weightKg: source.weightKg, reps: source.reps } : { ...EMPTY_SET_VALUES };
}
