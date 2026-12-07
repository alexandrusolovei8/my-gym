import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { MonthCalendar } from '@/features/progress/MonthCalendar';
import { useProgressOverview } from '@/features/progress/hooks';
import { useWeightFormat } from '@/features/settings/useWeightFormat';
import { useNow } from '@/features/workout/useNow';
import { weeklyStreak } from '@/lib/calendar';
import { formatShortDate, monthKey } from '@/lib/dates';
import { strings } from '@/lib/strings';

export function ProgressPage() {
  const overview = useProgressOverview();
  const now = useNow(60_000);
  const weight = useWeightFormat();

  if (overview === undefined) {
    return (
      <div className="mx-auto min-h-dvh max-w-md">
        <PageHeader title={strings.progress.title} />
        <p className="p-6 text-slate-400">{strings.common.loading}</p>
      </div>
    );
  }

  const streak = weeklyStreak(overview.workoutTimes, now);
  const thisMonth = overview.workoutTimes.filter((t) => monthKey(t) === monthKey(now)).length;

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-40">
      <PageHeader title={strings.progress.title} />
      <main className="flex flex-col gap-4 p-3">
        {overview.workoutTimes.length === 0 ? (
          <p className="py-8 text-center text-slate-400">{strings.progress.empty}</p>
        ) : (
          <>
            <section
              className="flex items-center gap-3 rounded-2xl bg-slate-900 p-4"
              title={strings.progress.streakHint}
            >
              <span className="text-3xl" aria-hidden="true">
                🔥
              </span>
              <div>
                <p className="text-lg font-bold text-slate-100">
                  {strings.progress.streak(streak)}
                </p>
                <p className="text-sm text-slate-400">
                  {strings.progress.monthWorkouts(thisMonth)}
                </p>
              </div>
            </section>

            <MonthCalendar workoutTimes={overview.workoutTimes} now={now} />

            <section aria-labelledby="recent-records">
              <h2
                id="recent-records"
                className="mb-2 text-sm font-semibold tracking-wide text-slate-400 uppercase"
              >
                {strings.progress.recentRecords}
              </h2>
              {overview.recentRecords.length === 0 ? (
                <p className="text-sm text-slate-500">{strings.progress.noRecords}</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {overview.recentRecords.map((record) => (
                    <li
                      key={`${record.setId}-${record.kind}`}
                      className="flex items-center gap-3 rounded-xl bg-slate-900 px-3 py-2"
                    >
                      <span aria-hidden="true">🏆</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-medium text-slate-100">{record.exerciseName}</p>
                        <p className="text-sm text-slate-400">
                          {strings.progress.recordKinds[record.kind]}:{' '}
                          <span className="font-semibold text-emerald-400">
                            {weight.withUnit(record.value)}
                          </span>{' '}
                          ({strings.progress.recordPrevious(weight.withUnit(record.previous))})
                        </p>
                      </div>
                      <span className="shrink-0 text-sm text-slate-500">
                        {formatShortDate(record.performedAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section aria-labelledby="progress-exercises">
              <h2
                id="progress-exercises"
                className="mb-2 text-sm font-semibold tracking-wide text-slate-400 uppercase"
              >
                {strings.progress.exercises}
              </h2>
              <ul className="flex flex-col gap-2">
                {overview.exercises.map(({ exercise, sessions, bestOneRepMaxKg }) => (
                  <li key={exercise.id}>
                    <Link
                      to={`/progress/${exercise.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-slate-100">
                          {exercise.name}
                        </span>
                        <span className="text-sm text-slate-400">
                          {strings.progress.exerciseMeta(
                            sessions,
                            weight.withUnit(bestOneRepMaxKg),
                          )}
                        </span>
                      </span>
                      <span aria-hidden="true" className="text-slate-500">
                        ›
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
