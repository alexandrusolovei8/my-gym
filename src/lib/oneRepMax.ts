import { roundTo2 } from './math';

/** Above this many reps the Epley estimate drifts too much to be trusted. */
export const RELIABLE_MAX_REPS = 12;

/**
 * Estimated one-rep max with the Epley formula: weight × (1 + reps / 30).
 * A single rep is the 1RM itself; no weight or no reps gives 0.
 */
export function estimateOneRepMax(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return weightKg;
  return roundTo2(weightKg * (1 + reps / 30));
}

export function isReliableEstimate(reps: number): boolean {
  return reps >= 1 && reps <= RELIABLE_MAX_REPS;
}
