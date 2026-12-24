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
  /** Most reps in one set without added weight. */
  maxReps: number;
  totalReps: number;
  /** Longest hold, for exercises logged in seconds. */
  bestDurationSec: number;
  totalDurationSec: number;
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
      maxReps: 0,
      totalReps: 0,
      bestDurationSec: 0,
      totalDurationSec: 0,
    };
    point.maxWeightKg = Math.max(point.maxWeightKg, set.weightKg);
    if (set.timed) {
      point.bestDurationSec = Math.max(point.bestDurationSec, set.reps);
      point.totalDurationSec += set.reps;
    } else {
      point.bestOneRepMaxKg = Math.max(
        point.bestOneRepMaxKg,
        estimateOneRepMax(set.weightKg, set.reps),
      );
      point.volumeKg = roundTo2(point.volumeKg + set.weightKg * set.reps);
      if (set.weightKg === 0) point.maxReps = Math.max(point.maxReps, set.reps);
      point.totalReps += set.reps;
    }
    byWorkout.set(set.workoutId, point);
  }
  return [...byWorkout.values()].sort((a, b) => a.performedAt - b.performedAt);
}

export type ProgressMetric =
  | 'maxWeightKg'
  | 'bestOneRepMaxKg'
  | 'volumeKg'
  | 'maxReps'
  | 'totalReps'
  | 'bestDurationSec'
  | 'totalDurationSec';

export type MetricUnit = 'weight' | 'reps' | 'seconds';

export const metricUnit = (metric: ProgressMetric): MetricUnit => {
  if (metric === 'maxReps' || metric === 'totalReps') return 'reps';
  if (metric === 'bestDurationSec' || metric === 'totalDurationSec') return 'seconds';
  return 'weight';
};

/** How an exercise is measured, judging by what has been logged. */
export type ProgressProfile = 'weighted' | 'bodyweight' | 'timed';

export function progressProfile(
  timed: boolean,
  points: readonly Pick<ProgressPoint, 'maxWeightKg'>[],
): ProgressProfile {
  if (timed) return 'timed';
  return points.length > 0 && points.every((point) => point.maxWeightKg === 0)
    ? 'bodyweight'
    : 'weighted';
}

/** Metrics worth charting for an exercise; the first one is the default. */
export function progressMetrics(
  profile: ProgressProfile,
  points: readonly ProgressPoint[],
): ProgressMetric[] {
  switch (profile) {
    case 'weighted':
      return ['bestOneRepMaxKg', 'maxWeightKg', 'volumeKg'];
    case 'bodyweight':
      return ['maxReps', 'totalReps'];
    case 'timed':
      return points.some((point) => point.maxWeightKg > 0)
        ? ['bestDurationSec', 'totalDurationSec', 'maxWeightKg']
        : ['bestDurationSec', 'totalDurationSec'];
  }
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
