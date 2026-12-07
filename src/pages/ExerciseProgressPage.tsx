import { lazy, Suspense, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { PageHeader } from '@/components/PageHeader';
import { useExerciseProgress } from '@/features/progress/hooks';
import type { ProgressMetric } from '@/features/progress/ProgressChart';
import { useNow } from '@/features/workout/useNow';
import { formatShortDate } from '@/lib/dates';
import { formatWeight } from '@/lib/format';
import { isReliableEstimate } from '@/lib/oneRepMax';
import { RECORD_KINDS } from '@/lib/personalRecords';
import { filterByRange, PROGRESS_RANGES, type ProgressRange } from '@/lib/progressSeries';
import { strings } from '@/lib/strings';

const ProgressChart = lazy(() => import('@/features/progress/ProgressChart'));

const METRICS: ProgressMetric[] = ['maxWeightKg', 'bestOneRepMaxKg', 'volumeKg'];

function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  format,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  format: (value: T) => string;
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-xl bg-slate-900 p-1">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          className={`min-h-11 flex-1 rounded-lg text-sm font-semibold focus-visible:outline-2 focus-visible:outline-emerald-400 ${option === value ? 'bg-slate-700 text-slate-100' : 'text-slate-400'}`}
          onClick={() => {
            onChange(option);
          }}
        >
          {format(option)}
        </button>
      ))}
    </div>
  );
}

export function ExerciseProgressPage() {
  const { exerciseId = '' } = useParams();
  const progress = useExerciseProgress(exerciseId);
  const now = useNow(60_000);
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
                  {record ? strings.progress.recordValue(formatWeight(record.value)) : '—'}
                </dd>
                {record && (
                  <dd className="text-xs text-slate-500">
                    {strings.progress.recordDetail(formatWeight(record.weightKg), record.reps)}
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
                <Suspense fallback={<div className="h-60 animate-pulse rounded-xl bg-slate-800" />}>
                  <ProgressChart points={points} metric={metric} />
                </Suspense>
              </div>
              {points.length < 2 && (
                <p className="px-2 pb-2 text-center text-sm text-slate-500">
                  {strings.progress.notEnoughData}
                </p>
              )}
              {/* Same data as a table for screen readers. */}
              <table className="sr-only">
                <thead>
                  <tr>
                    <th scope="col">{strings.progress.tableDate}</th>
                    <th scope="col">{strings.progress.tableValue}</th>
                  </tr>
                </thead>
                <tbody>
                  {points.map((point) => (
                    <tr key={point.workoutId}>
                      <td>{formatShortDate(point.performedAt)}</td>
                      <td>{formatWeight(point[metric])}</td>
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
            <p className="text-sm text-slate-500">{strings.progress.noRecords}</p>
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
                      {strings.progress.recordValue(formatWeight(event.value))}
                    </span>
                  </span>
                  <span className="text-slate-500">{formatShortDate(event.performedAt)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}
