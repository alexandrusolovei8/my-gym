import type { UUID } from '@/db/types';
import { useWeightFormat } from '@/features/settings/useWeightFormat';
import { formatDaysAgo } from '@/lib/format';
import { strings } from '@/lib/strings';
import { useLastSession } from './hooks';

interface LastSessionSummaryProps {
  exerciseId: UUID;
  workoutId: UUID;
  now: number;
  /** Sets are logged in seconds. */
  timed?: boolean;
}

/** "Última vez (hace 4 días): 60×8 · 62,5×6". */
export function LastSessionSummary({
  exerciseId,
  workoutId,
  now,
  timed = false,
}: LastSessionSummaryProps) {
  const last = useLastSession(exerciseId, workoutId);
  const weight = useWeightFormat();

  if (last === undefined) return null;
  if (last === null) {
    return <p className="text-sm text-slate-400">{strings.workout.firstTime}</p>;
  }

  return (
    <p className="text-sm text-slate-400">
      {strings.workout.lastTime(formatDaysAgo(last.workout.startedAt, now))}{' '}
      <span className="font-medium text-slate-300 tabular-nums">
        {last.sets
          .map((set) => {
            const badge = strings.workout.setTypeBadges[set.type];
            const value = timed
              ? `${set.weightKg > 0 ? `${weight.number(set.weightKg)}×` : ''}${String(set.reps)} s`
              : `${weight.number(set.weightKg)}×${String(set.reps)}`;
            return badge ? `${badge} ${value}` : value;
          })
          .join(' · ')}
      </span>
    </p>
  );
}
