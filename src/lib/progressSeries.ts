import { roundTo2 } from './math';
import { estimateOneRepMax } from './oneRepMax';
import { isRecordEligible, type PerformedSet } from './personalRecords';

export interface ProgressPoint {
  workoutId: string;
  performedAt: number;
  maxWeightKg: number;
  bestOneRepMaxKg: number;
  /** Sum of weight × reps of the working sets of that session. */
  volumeKg: number;
}

/** One point per workout (oldest first) for a single exercise's sets. */
export function exerciseProgress(sets: readonly PerformedSet[]): ProgressPoint[] {
  const byWorkout = new Map<string, ProgressPoint>();
  for (const set of sets) {
    if (!isRecordEligible(set)) continue;
    const point = byWorkout.get(set.workoutId) ?? {
      workoutId: set.workoutId,
      performedAt: set.performedAt,
      maxWeightKg: 0,
      bestOneRepMaxKg: 0,
      volumeKg: 0,
    };
    point.maxWeightKg = Math.max(point.maxWeightKg, set.weightKg);
    point.bestOneRepMaxKg = Math.max(
      point.bestOneRepMaxKg,
      estimateOneRepMax(set.weightKg, set.reps),
    );
    point.volumeKg = roundTo2(point.volumeKg + set.weightKg * set.reps);
    byWorkout.set(set.workoutId, point);
  }
  return [...byWorkout.values()].sort((a, b) => a.performedAt - b.performedAt);
}

export const PROGRESS_RANGES = ['3m', '6m', '1y', 'all'] as const;
export type ProgressRange = (typeof PROGRESS_RANGES)[number];

const RANGE_MONTHS: Record<Exclude<ProgressRange, 'all'>, number> = { '3m': 3, '6m': 6, '1y': 12 };

/** Keeps the points inside the range, counted back from `now` in calendar months. */
export function filterByRange<T extends { performedAt: number }>(
  points: readonly T[],
  range: ProgressRange,
  now: number,
): T[] {
  if (range === 'all') return [...points];
  const from = new Date(now);
  from.setMonth(from.getMonth() - RANGE_MONTHS[range]);
  return points.filter((point) => point.performedAt >= from.getTime());
}
