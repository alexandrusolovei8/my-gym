import { lazy, Suspense, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { Segmented } from '@/components/Segmented';
import { useExerciseProgress } from '@/features/progress/hooks';
import type { ProgressMetric } from '@/features/progress/ProgressChart';
import { useWeightFormat } from '@/features/settings/useWeightFormat';
import { useNow } from '@/features/workout/useNow';
import { formatShortDate } from '@/lib/dates';
import { isReliableEstimate } from '@/lib/oneRepMax';
import { RECORD_KINDS } from '@/lib/personalRecords';
import { filterByRange, PROGRESS_RANGES, type ProgressRange } from '@/lib/progressSeries';
import { strings } from '@/lib/strings';

const ProgressChart = lazy(() => import('@/features/progress/ProgressChart'));

const METRICS: ProgressMetric[] = ['maxWeightKg', 'bestOneRepMaxKg', 'volumeKg'];

export function ExerciseProgressPage() {
  const { exerciseId = '' } = useParams();
  const progress = useExerciseProgress(exerciseId);
  const now = useNow(60_000);
  const weight = useWeightFormat();
  const [metric, setMetric] = useState<ProgressMetric>('bestOneRepMaxKg');
  const [range, setRange] = useState<ProgressRange>('6m');

  if (progress === null) return <Navigate to="/progress" replace />;
  if (progress === undefined) return <p className="p-6 text-slate-400">{strings.common.loading}</p>;

  const { exercise, records, events } = progress;
  const points = filterByRange(progress.points, range, now);
  const metricName = strings.progress.metrics[metric];

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-28">
      <PageHeader title={exercise.name} backTo="/progress" />
      <main className="flex flex-col gap-4 p-3">
        <dl className="grid grid-cols-3 gap-2">
          {RECORD_KINDS.map((kind) => {
            const record = records[kind];
            return (
              <div key={kind} className="rounded-xl bg-slate-900 p-3">
                <dt className="text-xs text-slate-400 uppercase">
                  {strings.progress.recordKinds[kind]}
                </dt>
                <dd className="text-lg font-bold text-slate-100 tabular-nums">
                  {record ? weight.withUnit(record.value) : '—'}
                </dd>
                {record && (
                  <dd className="text-xs text-slate-400">
                    {strings.progress.recordDetail(weight.withUnit(record.weightKg), record.reps)}
                    {kind === 'oneRepMax' && !isReliableEstimate(record.reps) && (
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
          options={METRICS}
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
                    <th scope="col">{strings.progress.tableValue(weight.unit)}</th>
                  </tr>
                </thead>
                <tbody>
                  {points.map((point) => (
                    <tr key={point.workoutId}>
                      <td>{formatShortDate(point.performedAt)}</td>
                      <td>{weight.number(point[metric])}</td>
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
              {events.map((event) => (
                <li
                  key={`${event.setId}-${event.kind}`}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-sm"
                >
                  <span className="text-slate-300">
                    🏆 {strings.progress.recordKinds[event.kind]}{' '}
                    <span className="font-semibold text-emerald-400">
                      {weight.withUnit(event.value)}
                    </span>
                  </span>
                  <span className="text-slate-400">{formatShortDate(event.performedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
