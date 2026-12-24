import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { ChartIcon, ChevronRightIcon, FlameIcon, TrophyIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { BodyweightCard } from '@/features/progress/BodyweightCard';
import { MonthCalendar } from '@/features/progress/MonthCalendar';
import { useProgressOverview, type ExerciseSummary } from '@/features/progress/hooks';
import { MuscleSetsCard } from '@/features/progress/MuscleSetsCard';
import { formatHold, formatPrevious, formatRecord } from '@/features/progress/recordFormat';
import { StartActions } from '@/features/settings/StartActions';
import { useWeightFormat } from '@/features/settings/useWeightFormat';
import { useNow } from '@/features/workout/useNow';
import { weeklyStreak } from '@/lib/calendar';
import { formatShortDate, monthKey } from '@/lib/dates';
import { strings } from '@/lib/strings';

export function ProgressPage() {
  const overview = useProgressOverview();
  const now = useNow(60_000);
  const weight = useWeightFormat();

  const bestLabel = ({ profile, best }: ExerciseSummary) => {
    const value = {
      weighted: () => weight.withUnit(best),
      bodyweight: () => strings.progress.repsValue(best),
      timed: () => formatHold(best),
    }[profile]();
    return strings.progress.bestLabel[profile](value);
  };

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
          <EmptyState icon={<ChartIcon />} text={strings.progress.empty}>
            <StartActions />
          </EmptyState>
        ) : (
          <>
            <section
              className="flex items-center gap-3 rounded-2xl bg-slate-900 p-4"
              title={strings.progress.streakHint}
            >
              <FlameIcon width={32} height={32} className="shrink-0 text-orange-400" />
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

            <MuscleSetsCard sets={overview.muscleSets} now={now} />

            <BodyweightCard
              entries={overview.bodyweight}
              latestWorkout={overview.latestWorkout}
              now={now}
            />

            <section aria-labelledby="recent-records">
              <h2
                id="recent-records"
                className="mb-2 text-sm font-semibold tracking-wide text-slate-400 uppercase"
              >
                {strings.progress.recentRecords}
              </h2>
              {overview.recentRecords.length === 0 ? (
                <p className="text-sm text-slate-400">{strings.progress.noRecords}</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {overview.recentRecords.map((record) => {
                    const shown = formatRecord(record, weight, record.timed);
                    return (
                      <li
                        key={`${record.setId}-${record.kind}`}
                        className="flex items-center gap-3 rounded-xl bg-slate-900 px-3 py-2"
                      >
                        <TrophyIcon className="shrink-0 text-amber-300" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-slate-100">
                            {record.exerciseName}
                          </p>
                          <p className="text-sm text-slate-400">
                            {strings.progress.recordKinds[record.kind]}:{' '}
                            <span className="font-semibold text-emerald-400">{shown.value}</span>
                          </p>
                          <p className="text-sm text-slate-400">
                            {shown.detail && `${shown.detail} · `}
                            {strings.progress.recordPrevious(
                              formatPrevious(record.kind, record.previous, weight),
                            )}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm text-slate-400">
                          {formatShortDate(record.performedAt)}
                        </span>
                      </li>
                    );
                  })}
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
                {overview.exercises.map((summary) => (
                  <li key={summary.exercise.id}>
                    <Link
                      to={`/progress/${summary.exercise.id}`}
                      className="flex items-center justify-between gap-3 rounded-xl bg-slate-900 px-4 py-3 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
                    >
                      <span className="min-w-0">
                        <span className="block truncate font-medium text-slate-100">
                          {summary.exercise.name}
                        </span>
                        <span className="text-sm text-slate-400">
                          {strings.progress.exerciseMeta(summary.sessions, bestLabel(summary))}
                        </span>
                      </span>
                      <ChevronRightIcon width={18} height={18} className="text-slate-400" />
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
