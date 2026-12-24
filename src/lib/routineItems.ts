import type { RoutineItem, SetType } from '@/db/types';

export const DEFAULT_TARGET_SETS = 3;

/** Items sorted by `order` with `order` renumbered 0..n-1. */
export function normalizeOrder(items: readonly RoutineItem[]): RoutineItem[] {
  return [...items].sort((a, b) => a.order - b.order).map((item, order) => ({ ...item, order }));
}

/** Appends an exercise (ignored if already present). */
export function appendItem(
  items: readonly RoutineItem[],
  exerciseId: string,
  targetSets = DEFAULT_TARGET_SETS,
): RoutineItem[] {
  const sorted = normalizeOrder(items);
  if (sorted.some((item) => item.exerciseId === exerciseId)) return sorted;
  return [...sorted, { exerciseId, order: sorted.length, targetSets }];
}

export function removeItem(items: readonly RoutineItem[], exerciseId: string): RoutineItem[] {
  return normalizeOrder(items.filter((item) => item.exerciseId !== exerciseId));
}

/** Puts a removed item back at its old position (no-op if the exercise is there). */
export function insertItem(items: readonly RoutineItem[], item: RoutineItem): RoutineItem[] {
  const sorted = normalizeOrder(items);
  if (sorted.some((other) => other.exerciseId === item.exerciseId)) return sorted;
  sorted.splice(Math.min(item.order, sorted.length), 0, item);
  return sorted.map((other, order) => ({ ...other, order }));
}

/**
 * Swaps an exercise for another, keeping its place and targets. If the new one
 * is already in the routine, the old one is just removed.
 */
export function replaceItem(
  items: readonly RoutineItem[],
  fromId: string,
  toId: string,
): RoutineItem[] {
  if (fromId === toId) return normalizeOrder(items);
  if (items.some((item) => item.exerciseId === toId)) return removeItem(items, fromId);
  return normalizeOrder(
    items.map((item) => (item.exerciseId === fromId ? { ...item, exerciseId: toId } : item)),
  );
}

/** Moves an exercise one position up (-1) or down (+1); no-op at the edges. */
export function moveItem(
  items: readonly RoutineItem[],
  exerciseId: string,
  direction: -1 | 1,
): RoutineItem[] {
  const sorted = normalizeOrder(items);
  const from = sorted.findIndex((item) => item.exerciseId === exerciseId);
  const to = from + direction;
  const moving = sorted[from];
  const other = sorted[to];
  if (from === -1 || !moving || !other) return sorted;
  sorted[from] = other;
  sorted[to] = moving;
  return sorted.map((item, order) => ({ ...item, order }));
}

/** Changes the targets of one exercise. An empty `targetReps` removes it. */
export function updateItemTargets(
  items: readonly RoutineItem[],
  exerciseId: string,
  targets: { targetSets?: number; targetReps?: string },
): RoutineItem[] {
  return normalizeOrder(items).map((item) => {
    if (item.exerciseId !== exerciseId) return item;
    const next: RoutineItem = { ...item };
    if (targets.targetSets !== undefined)
      next.targetSets = Math.max(1, Math.round(targets.targetSets));
    if (targets.targetReps !== undefined) {
      const reps = targets.targetReps.trim();
      if (reps === '') delete next.targetReps;
      else next.targetReps = reps;
    }
    return next;
  });
}

/** First number of a rep target: "8-12" -> 8, "10" -> 10, "AMRAP" -> undefined. */
export function minRepsFromTarget(target: string | undefined): number | undefined {
  const match = target?.match(/\d+/);
  return match ? Number(match[0]) : undefined;
}

/** "8" when every rep count is the same, "6-10" otherwise, undefined without sets. */
export function repRange(reps: readonly number[]): string | undefined {
  if (reps.length === 0) return undefined;
  const min = Math.min(...reps);
  const max = Math.max(...reps);
  return min === max ? String(min) : `${String(min)}-${String(max)}`;
}

/**
 * Routine items from the exercise groups of a workout: one item per exercise,
 * with as many target sets as were done and the rep range of the completed ones.
 */
export function itemsFromWorkout(
  groups: readonly {
    exerciseId: string;
    sets: readonly { reps: number; completed: boolean; type?: SetType }[];
  }[],
): RoutineItem[] {
  return groups.map((group, order) => {
    const item: RoutineItem = {
      exerciseId: group.exerciseId,
      order,
      targetSets: Math.max(1, group.sets.length),
    };
    // Warm-up reps say nothing about the target.
    const range = repRange(
      group.sets.filter((set) => set.completed && set.type !== 'warmup').map((set) => set.reps),
    );
    if (range !== undefined) item.targetReps = range;
    return item;
  });
}
