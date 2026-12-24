import { lazy, Suspense, useState } from 'react';
import { Navigate, useLocation, useParams } from 'react-router-dom';
import { TrophyIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { Segmented } from '@/components/Segmented';
import { useExerciseProgress } from '@/features/progress/hooks';
import { formatRecord } from '@/features/progress/recordFormat';
import { useWeightFormat } from '@/features/settings/useWeightFormat';
import { useNow } from '@/features/workout/useNow';
import { formatShortDate } from '@/lib/dates';
import { isReliableEstimate } from '@/lib/oneRepMax';
import { RECORD_KINDS, type RecordKind } from '@/lib/personalRecords';
import {
  filterByRange,
  metricUnit,
  PROGRESS_RANGES,
  progressMetrics,
  progressProfile,
  type ProgressMetric,
  type ProgressProfile,
  type ProgressRange,
} from '@/lib/progressSeries';
import { strings } from '@/lib/strings';

const ProgressChart = lazy(() => import('@/features/progress/ProgressChart'));

/** Records that always have a card; others appear once there is one. */
const MAIN_KINDS: Record<ProgressProfile, readonly RecordKind[]> = {
  weighted: ['weight', 'oneRepMax', 'setVolume'],
  bodyweight: ['reps'],
  timed: ['duration'],
};

const COLUMNS = ['grid-cols-1', 'grid-cols-1', 'grid-cols-2', 'grid-cols-2'];

export function ExerciseProgressPage() {
  const { exerciseId = '' } = useParams();
  const location = useLocation();
  const progress = useExerciseProgress(exerciseId);
  const now = useNow(60_000);
  const weight = useWeightFormat();
  const [chosenMetric, setMetric] = useState<ProgressMetric | null>(null);
  const [range, setRange] = useState<ProgressRange>('6m');
  // Opened from a workout: the back arrow returns there.
  const from = (location.state as { from?: unknown } | null)?.from;
  const backTo = typeof from === 'string' ? from : '/progress';

  if (progress === null) return <Navigate to="/progress" replace />;
  if (progress === undefined) return <p className="p-6 text-slate-400">{strings.common.loading}</p>;

  const { exercise, records, events } = progress;
  const timed = exercise.measure === 'time';
  const profile =
    progress.points.length === 0 && !timed && exercise.equipment === 'bodyweight'
      ? 'bodyweight'
      : progressProfile(timed, progress.points);
  const metrics = progressMetrics(profile, progress.points);
  const metric =
    chosenMetric && metrics.includes(chosenMetric) ? chosenMetric : (metrics[0] ?? 'volumeKg');
  const kinds = RECORD_KINDS.filter((kind) => MAIN_KINDS[profile].includes(kind) || records[kind]);
  const points = filterByRange(progress.points, range, now);
  const metricName = strings.progress.metrics[metric];
  const unitKind = metricUnit(metric);
  const unitName = unitKind === 'weight' ? weight.unit : strings.progress.metricUnits[unitKind];

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-28">
      <PageHeader title={exercise.name} backTo={backTo} />
      <main className="flex flex-col gap-4 p-3">
        <dl className={`grid gap-2 ${COLUMNS[kinds.length] ?? 'grid-cols-2'}`}>
          {kinds.map((kind) => {
            const record = records[kind];
            const shown = record && formatRecord(record, weight, timed);
            return (
              <div
                key={kind}
                // "77,5 kg × 8" does not fit in a third of a phone screen.
                className={`rounded-xl bg-slate-900 p-3 ${kind === 'setVolume' && kinds.length === 3 ? 'col-span-full' : ''}`}
              >
                <dt className="text-xs text-slate-400 uppercase">
                  {strings.progress.recordKinds[kind]}
                </dt>
                <dd className="text-lg font-bold text-slate-100 tabular-nums">
                  {shown?.value ?? '—'}
                </dd>
                {shown?.detail && (
                  <dd className="text-xs text-slate-400">
                    {shown.detail}
                    {kind === 'oneRepMax' && !isReliableEstimate(record?.reps ?? 0) && (
                      <span title={strings.progress.unreliable}> *</span>
                    )}
                  </dd>
                )}
              </div>
            );
          })}
        </dl>

        <Segmented
          label={strings.progress.metricLabel}
          options={metrics}
          value={metric}
          onChange={setMetric}
          format={(m) => strings.progress.metrics[m]}
        />

        <figure className="rounded-2xl bg-slate-900 p-2">
          <figcaption className="sr-only">
            {strings.progress.chartLabel(metricName, exercise.name)}
          </figcaption>
          {points.length === 0 ? (
            <p className="p-6 text-center text-slate-400">{strings.progress.noData}</p>
          ) : (
            <>
              <div aria-hidden="true">
                <Suspense
                  fallback={
                    <div className="h-60 rounded-xl bg-slate-800 motion-safe:animate-pulse" />
                  }
                >
                  <ProgressChart points={points} metric={metric} unit={weight.unit} />
                </Suspense>
              </div>
              {points.length < 2 && (
                <p className="px-2 pb-2 text-center text-sm text-slate-400">
                  {strings.progress.notEnoughData}
                </p>
              )}
              {/* Same data as a table for screen readers. */}
              <table className="sr-only">
                <thead>
                  <tr>
                    <th scope="col">{strings.progress.tableDate}</th>
                    <th scope="col">{strings.progress.tableValue(unitName)}</th>
                  </tr>
                </thead>
                <tbody>
                  {points.map((point) => (
                    <tr key={point.workoutId}>
                      <td>{formatShortDate(point.performedAt)}</td>
                      <td>
                        {unitKind === 'weight'
                          ? weight.number(point[metric])
                          : String(point[metric])}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
        </figure>

        <Segmented
          label={strings.progress.rangeLabel}
          options={PROGRESS_RANGES}
          value={range}
          onChange={setRange}
          format={(r) => strings.progress.ranges[r]}
        />

        <section aria-labelledby="record-history">
          <h2
            id="record-history"
            className="mb-2 text-sm font-semibold tracking-wide text-slate-400 uppercase"
          >
            {strings.progress.history}
          </h2>
          {events.length === 0 ? (
            <p className="text-sm text-slate-400">{strings.progress.noRecords}</p>
          ) : (
            <ul className="flex flex-col divide-y divide-slate-800 rounded-xl bg-slate-900">
              {events.map((event) => {
                const shown = formatRecord(event, weight, timed);
                return (
                  <li
                    key={`${event.setId}-${event.kind}`}
                    className="flex items-center gap-2 px-3 py-2 text-sm"
                  >
                    <TrophyIcon width={16} height={16} className="shrink-0 text-amber-300" />
                    <span className="min-w-0 flex-1 text-slate-300">
                      {strings.progress.recordKinds[event.kind]}{' '}
                      <span className="font-semibold text-emerald-400">{shown.value}</span>
                      {event.kind === 'setVolume' && shown.detail && (
                        <span className="text-slate-400"> · {shown.detail}</span>
                      )}
                    </span>
                    <span className="shrink-0 text-slate-400">
                      {formatShortDate(event.performedAt)}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
