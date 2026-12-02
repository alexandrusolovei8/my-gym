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
 * Groups a workout's sets by exercise. Exercises appear in the order they were
 * added (earliest set), and sets inside each exercise by `order`.
 */
export function groupSetsByExercise<T extends GroupableSet>(
  sets: readonly T[],
): ExerciseGroup<T>[] {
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
    .sort(([, a], [, b]) => a.firstCreatedAt - b.firstCreatedAt)
    .map(([exerciseId, group]) => ({
      exerciseId,
      sets: group.sets.sort((a, b) => a.order - b.order),
    }));
}
