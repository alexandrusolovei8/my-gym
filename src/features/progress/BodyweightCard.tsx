import { useState } from 'react';
import { Button } from '@/components/Button';
import { guard } from '@/components/guard';
import { useToastStore } from '@/components/toastStore';
import type { Workout } from '@/db/types';
import { useWeightFormat } from '@/features/settings/useWeightFormat';
import { workoutActions } from '@/features/workout/workoutActions';
import type { BodyweightEntry } from '@/lib/bodyweight';
import { dayKey } from '@/lib/calendar';
import { formatShortDate } from '@/lib/dates';
import { parseDecimal } from '@/lib/format';
import { strings } from '@/lib/strings';
import { fromDisplayWeight } from '@/lib/units';

/** Trend of the last entries; the numbers are listed below it. */
function Sparkline({ values }: { values: readonly number[] }) {
  if (values.length < 2) return null;
  const min = Math.min(...values);
  const range = Math.max(...values) - min || 1;
  const points = values
    .map(
      (value, index) =>
        `${String((index / (values.length - 1)) * 100)},${String(36 - ((value - min) / range) * 32)}`,
    )
    .join(' ');
  return (
    <svg
      viewBox="0 0 100 40"
      preserveAspectRatio="none"
      className="h-14 w-full text-emerald-400"
      aria-hidden="true"
    >
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

interface BodyweightCardProps {
  /** Oldest first. */
  entries: readonly BodyweightEntry[];
  latestWorkout: Workout | undefined;
  now: number;
}

/** Bodyweight log. Each weigh-in lives on the workout of that day. */
export function BodyweightCard({ entries, latestWorkout, now }: BodyweightCardProps) {
  const weight = useWeightFormat();
  const showToast = useToastStore((state) => state.show);
  const [draft, setDraft] = useState('');
  const first = entries[0];
  const latest = entries.at(-1);
  const today =
    latestWorkout && dayKey(latestWorkout.startedAt) === dayKey(now) ? latestWorkout : undefined;
  const parsed = parseDecimal(draft);

  const save = () => {
    if (!today || parsed === undefined || parsed <= 0) return;
    void guard(
      workoutActions.setBodyweight(today.id, fromDisplayWeight(parsed, weight.unit)).then(() => {
        setDraft('');
        showToast({ message: strings.progress.bodyweightSaved });
      }),
    );
  };

  const change = first && latest ? weight.value(latest.kg) - weight.value(first.kg) : 0;

  return (
    <section
      aria-labelledby="bodyweight"
      className="flex flex-col gap-2 rounded-2xl bg-slate-900 p-3"
    >
      <h2 id="bodyweight" className="font-semibold text-slate-100">
        {strings.progress.bodyweightTitle}
      </h2>
      {latest ? (
        <>
          <p className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-2xl font-bold text-slate-100 tabular-nums">
              {weight.withUnit(latest.kg)}
            </span>
            <span className="text-sm text-slate-400">
              {strings.progress.bodyweightLatest(formatShortDate(latest.at))}
              {entries.length > 1 &&
                ` · ${strings.progress.bodyweightChange(
                  `${change > 0 ? '+' : ''}${change.toLocaleString('es-ES', { maximumFractionDigits: 1 })} ${weight.unit}`,
                )}`}
            </span>
          </p>
          <Sparkline values={entries.slice(-30).map((entry) => entry.kg)} />
          <ul
            aria-label={strings.progress.bodyweightHistory}
            className="flex flex-col divide-y divide-slate-800 text-sm"
          >
            {entries
              .slice(-4)
              .reverse()
              .map((entry) => (
                <li key={entry.workoutId} className="flex justify-between py-1.5">
                  <span className="text-slate-400">{formatShortDate(entry.at)}</span>
                  <span className="font-medium text-slate-200 tabular-nums">
                    {weight.withUnit(entry.kg)}
                  </span>
                </li>
              ))}
          </ul>
        </>
      ) : (
        <p className="text-sm text-slate-400">{strings.progress.bodyweightEmpty}</p>
      )}
      {today ? (
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            save();
          }}
        >
          <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm font-medium text-slate-300">
            {strings.progress.bodyweightLog(weight.unit)}
            <input
              inputMode="decimal"
              value={draft}
              onChange={(event) => {
                setDraft(event.target.value);
              }}
              className="min-h-11 w-full rounded-xl bg-slate-800 px-3 text-base text-slate-100 focus:outline-2 focus:outline-emerald-400"
            />
          </label>
          <Button type="submit" disabled={parsed === undefined || parsed <= 0}>
            {strings.common.save}
          </Button>
        </form>
      ) : (
        <p className="text-sm text-slate-400">{strings.progress.bodyweightNeedsWorkout}</p>
      )}
    </section>
  );
}
