export interface GroupableSet {
  exerciseId: string;
  order: number;
  createdAt: number;
}

export interface ExerciseGroup<T extends GroupableSet> {
  exerciseId: string;
  sets: T[];
}

/**
 * Groups a workout's sets by exercise, sets inside each exercise by `order`.
 * Exercises follow `exerciseOrder` (the user's manual order); any exercise not
 * in it comes after, in the order it was added (earliest set).
 */
export function groupSetsByExercise<T extends GroupableSet>(
  sets: readonly T[],
  exerciseOrder: readonly string[] = [],
): ExerciseGroup<T>[] {
  const position = new Map(exerciseOrder.map((id, index) => [id, index]));
  const groups = new Map<string, { firstCreatedAt: number; sets: T[] }>();

  for (const set of sets) {
    const group = groups.get(set.exerciseId);
    if (group) {
      group.sets.push(set);
      group.firstCreatedAt = Math.min(group.firstCreatedAt, set.createdAt);
    } else {
      groups.set(set.exerciseId, { firstCreatedAt: set.createdAt, sets: [set] });
    }
  }

  return [...groups.entries()]
    .sort(
      ([idA, a], [idB, b]) =>
        (position.get(idA) ?? Infinity) - (position.get(idB) ?? Infinity) ||
        a.firstCreatedAt - b.firstCreatedAt,
    )
    .map(([exerciseId, group]) => ({
      exerciseId,
      sets: group.sets.sort((a, b) => a.order - b.order),
    }));
}

/** Moves an id one position up (-1) or down (+1); no-op at the edges. */
export function moveId(ids: readonly string[], id: string, direction: -1 | 1): string[] {
  const next = [...ids];
  const from = next.indexOf(id);
  const to = from + direction;
  const moving = next[from];
  const other = next[to];
  if (from === -1 || moving === undefined || other === undefined) return next;
  next[from] = other;
  next[to] = moving;
  return next;
}
