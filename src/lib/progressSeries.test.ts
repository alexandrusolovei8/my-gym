import type { PerformedSet } from './personalRecords';
import {
  exerciseProgress,
  filterByRange,
  progressMetrics,
  progressProfile,
} from './progressSeries';

const set = (
  workoutId: string,
  performedAt: number,
  weightKg: number,
  reps: number,
  extra: Partial<PerformedSet> = {},
): PerformedSet => ({
  id: `${workoutId}-${String(weightKg)}-${String(reps)}`,
  exerciseId: 'bench',
  workoutId,
  order: 0,
  weightKg,
  reps,
  type: 'normal',
  completed: true,
  performedAt,
  ...extra,
});

describe('exerciseProgress', () => {
  it('builds one point per workout, oldest first', () => {
    const points = exerciseProgress([
      set('w2', 2000, 70, 5),
      set('w1', 1000, 60, 10),
      set('w1', 1000, 65, 8),
      set('w1', 1000, 40, 10, { type: 'warmup' }),
      set('w2', 2000, 90, 5, { completed: false }),
    ]);

    expect(points).toEqual([
      {
        workoutId: 'w1',
        performedAt: 1000,
        maxWeightKg: 65,
        bestOneRepMaxKg: 82.33,
        volumeKg: 1120,
        maxReps: 0,
        totalReps: 18,
        bestDurationSec: 0,
        totalDurationSec: 0,
      },
      {
        workoutId: 'w2',
        performedAt: 2000,
        maxWeightKg: 70,
        bestOneRepMaxKg: 81.67,
        volumeKg: 350,
        maxReps: 0,
        totalReps: 5,
        bestDurationSec: 0,
        totalDurationSec: 0,
      },
    ]);
  });
});

describe('filterByRange', () => {
  const now = new Date(2026, 11, 7).getTime();
  const at = (y: number, m: number, d: number) => ({ performedAt: new Date(y, m, d).getTime() });
  const points = [
    at(2025, 10, 1),
    at(2026, 5, 10),
    at(2026, 8, 6),
    at(2026, 8, 8),
    at(2026, 11, 1),
  ];

  it('keeps everything for "all"', () => {
    expect(filterByRange(points, 'all', now)).toHaveLength(5);
  });

  it('counts calendar months back from now', () => {
    expect(filterByRange(points, '3m', now)).toEqual([at(2026, 8, 8), at(2026, 11, 1)]);
    expect(filterByRange(points, '6m', now)).toHaveLength(4);
    expect(filterByRange(points, '1y', now)).toHaveLength(4);
  });
});

describe('progressProfile', () => {
  it('picks what is worth charting for each kind of exercise', () => {
    const base = {
      maxWeightKg: 0,
      bestOneRepMaxKg: 0,
      volumeKg: 0,
      maxReps: 10,
      totalReps: 24,
      bestDurationSec: 0,
      totalDurationSec: 0,
      workoutId: 'w1',
      performedAt: 1,
    };

    expect(progressProfile(false, [base])).toBe('bodyweight');
    expect(progressProfile(false, [{ ...base, maxWeightKg: 20 }])).toBe('weighted');
    expect(progressProfile(true, [base])).toBe('timed');
    expect(progressMetrics('bodyweight', [base])).toEqual(['maxReps', 'totalReps']);
    expect(progressMetrics('timed', [base])).toEqual(['bestDurationSec', 'totalDurationSec']);
  });
});
