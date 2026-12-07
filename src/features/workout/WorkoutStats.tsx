import { useWeightFormat } from '@/features/settings/useWeightFormat';
import { formatDuration } from '@/lib/format';
import { strings } from '@/lib/strings';
import type { WorkoutSummary } from '@/lib/workoutSummary';

/** 2×2 grid with duration, exercises, completed sets and volume. */
export function WorkoutStats({ summary }: { summary: WorkoutSummary }) {
  const weight = useWeightFormat();
  const stats = [
    { label: strings.finish.duration, value: formatDuration(summary.durationMs) },
    { label: strings.finish.exercises, value: String(summary.exerciseCount) },
    { label: strings.finish.sets, value: String(summary.completedSets) },
    {
      label: strings.finish.volume,
      value: weight.withUnit(summary.volumeKg),
    },
  ];

  return (
    <dl className="grid grid-cols-2 gap-2">
      {stats.map((stat) => (
        <div key={stat.label} className="rounded-xl bg-slate-800 p-3">
          <dt className="text-xs text-slate-400 uppercase">{stat.label}</dt>
          <dd className="text-xl font-bold text-slate-100 tabular-nums">{stat.value}</dd>
        </div>
      ))}
    </dl>
  );
}
