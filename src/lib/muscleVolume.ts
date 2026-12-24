import { MUSCLE_GROUPS, type MuscleGroup, type SetType } from '@/db/types';

export interface MuscleSet {
  muscleGroup: MuscleGroup;
  type: SetType;
  completed: boolean;
  performedAt: number;
}

export interface MuscleGroupSets {
  muscleGroup: MuscleGroup;
  sets: number;
}

/** Midnight (local) seven days after `weekStart`, safe across DST changes. */
export function addWeeks(weekStart: number, weeks: number): number {
  const date = new Date(weekStart);
  date.setDate(date.getDate() + weeks * 7);
  return date.getTime();
}

/**
 * Working sets per muscle group in the week that starts at `weekStart`
 * (completed sets, warm-ups excluded), busiest group first.
 */
export function weeklyMuscleSets(sets: readonly MuscleSet[], weekStart: number): MuscleGroupSets[] {
  const end = addWeeks(weekStart, 1);
  const counts = new Map<MuscleGroup, number>();
  for (const set of sets) {
    if (!set.completed || set.type === 'warmup') continue;
    if (set.performedAt < weekStart || set.performedAt >= end) continue;
    counts.set(set.muscleGroup, (counts.get(set.muscleGroup) ?? 0) + 1);
  }
  return [...counts]
    .map(([muscleGroup, count]) => ({ muscleGroup, sets: count }))
    .sort(
      (a, b) =>
        b.sets - a.sets ||
        MUSCLE_GROUPS.indexOf(a.muscleGroup) - MUSCLE_GROUPS.indexOf(b.muscleGroup),
    );
}
