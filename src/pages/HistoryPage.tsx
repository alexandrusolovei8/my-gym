import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { HistoryIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { StartActions } from '@/features/settings/StartActions';
import { useWorkoutHistory } from '@/features/history/hooks';
import { formatWorkoutDate, groupByMonth } from '@/lib/dates';
import { useWeightFormat } from '@/features/settings/useWeightFormat';
import { formatDuration } from '@/lib/format';
import { formatExerciseList } from '@/lib/history';
import { strings } from '@/lib/strings';

export function HistoryPage() {
  const entries = useWorkoutHistory();
  const weight = useWeightFormat();

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-40">
      <PageHeader title={strings.history.title} />
      <main className="flex flex-col gap-5 p-3">
        {entries === undefined && <p className="text-slate-400">{strings.common.loading}</p>}
        {entries?.length === 0 && (
          <EmptyState icon={<HistoryIcon />} text={strings.history.empty}>
            <StartActions />
          </EmptyState>
        )}
        {entries &&
          groupByMonth(entries, (entry) => entry.workout.startedAt).map((month) => (
            <section key={month.key} aria-labelledby={`month-${month.key}`}>
              <h2
                id={`month-${month.key}`}
                className="mb-2 text-sm font-semibold tracking-wide text-slate-400 uppercase"
              >
                {month.label}
              </h2>
              <ul className="flex flex-col gap-2">
                {month.items.map(({ workout, summary, exerciseNames }) => (
                  <li key={workout.id}>
                    <Link
                      to={`/history/${workout.id}`}
                      className="block rounded-2xl bg-slate-900 p-4 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
                    >
                      <p className="font-semibold text-slate-100">
                        {formatWorkoutDate(workout.startedAt)}
                      </p>
                      <p className="text-sm text-slate-400 tabular-nums">
                        {strings.history.entryMeta(
                          formatDuration(summary.durationMs),
                          summary.completedSets,
                          weight.withUnit(summary.volumeKg),
                        )}
                      </p>
                      {exerciseNames.length > 0 && (
                        <p className="mt-1 truncate text-sm text-slate-300">
                          {formatExerciseList(exerciseNames)}
                        </p>
                      )}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
      </main>
    </div>
  );
}
