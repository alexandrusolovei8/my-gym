import { Link } from 'react-router-dom';
import { ChevronRightIcon } from '@/components/icons';
import type { Workout } from '@/db/types';
import { useWeightFormat } from '@/features/settings/useWeightFormat';
import { formatWorkoutDate } from '@/lib/dates';
import { formatDuration } from '@/lib/format';
import { formatExerciseList, type HistoryEntry } from '@/lib/history';
import { strings } from '@/lib/strings';

/** Summary of the last finished workout, linking to its detail. */
export function LastWorkoutCard({ entry }: { entry: HistoryEntry<Workout> }) {
  const weight = useWeightFormat();
  const { workout, summary, exerciseNames } = entry;
  const stats = [
    { label: strings.finish.duration, value: formatDuration(summary.durationMs) },
    { label: strings.finish.sets, value: String(summary.completedSets) },
    { label: strings.finish.volume, value: weight.withUnit(Math.round(summary.volumeKg)) },
  ];

  return (
    <Link
      to={`/history/${workout.id}`}
      className="block rounded-2xl bg-slate-900 p-4 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold tracking-wide text-slate-400 uppercase">
          {strings.home.lastSession}
        </span>
        <ChevronRightIcon width={18} height={18} className="text-slate-400" />
      </span>
      <span className="block font-semibold text-slate-100">
        {formatWorkoutDate(workout.startedAt)}
      </span>
      {exerciseNames.length > 0 && (
        <span className="block truncate text-sm text-slate-300">
          {formatExerciseList(exerciseNames)}
        </span>
      )}
      <span className="mt-2 grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <span key={stat.label} className="rounded-xl bg-slate-800 p-2">
            <span className="block text-xs text-slate-400">{stat.label}</span>
            <span className="block font-bold text-slate-100 tabular-nums">{stat.value}</span>
          </span>
        ))}
      </span>
    </Link>
  );
}
