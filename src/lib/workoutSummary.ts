import type { SetType } from '@/db/types';
import { roundTo2 } from './math';

export interface SummarySet {
  exerciseId: string;
  weightKg: number;
  reps: number;
  type: SetType;
  completed: boolean;
}

export interface WorkoutSummary {
  durationMs: number;
  exerciseCount: number;
  completedSets: number;
  incompleteSets: number;
  /** Sum of weight × reps of completed working sets (warm-ups excluded). */
  volumeKg: number;
}

/**
 * @param durationMs training time, pauses excluded (see `activeDurationMs`).
 * @param timedExerciseIds exercises logged in seconds: no volume.
 */
export function summarizeWorkout(
  durationMs: number,
  sets: readonly SummarySet[],
  timedExerciseIds: ReadonlySet<string> = new Set(),
): WorkoutSummary {
  const completed = sets.filter((set) => set.completed);
  const volumeKg = completed
    .filter((set) => set.type !== 'warmup' && !timedExerciseIds.has(set.exerciseId))
    .reduce((total, set) => total + set.weightKg * set.reps, 0);

  return {
    durationMs: Math.max(0, durationMs),
    exerciseCount: new Set(sets.map((set) => set.exerciseId)).size,
    completedSets: completed.length,
    incompleteSets: sets.length - completed.length,
    volumeKg: roundTo2(volumeKg),
  };
}
