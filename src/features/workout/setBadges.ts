import type { WorkoutSet } from '@/db/types';
import { formatWeight } from '@/lib/format';
import { strings } from '@/lib/strings';

/** "RPE 8,5", or nothing when the set has no RPE. */
export const rpeLabel = (rpe: WorkoutSet['rpe']): string | undefined =>
  rpe === undefined ? undefined : strings.workout.rpeBadge(formatWeight(rpe));

/** Accessible summary of a set's type and effort: "calentamiento, RPE 8". */
export function describeSet(set: Pick<WorkoutSet, 'type' | 'rpe'>): string {
  return [
    set.type === 'normal' ? undefined : strings.workout.setTypes[set.type].toLowerCase(),
    rpeLabel(set.rpe),
  ]
    .filter(Boolean)
    .join(', ');
}
