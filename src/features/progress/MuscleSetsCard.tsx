import { useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { startOfWeek } from '@/lib/calendar';
import { formatShortDate } from '@/lib/dates';
import { addWeeks, weeklyMuscleSets, type MuscleSet } from '@/lib/muscleVolume';
import { strings } from '@/lib/strings';

const navButton =
  'flex size-11 items-center justify-center rounded-lg text-slate-300 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-30';

/** Working sets per muscle group, one week at a time. */
export function MuscleSetsCard({ sets, now }: { sets: readonly MuscleSet[]; now: number }) {
  const [weeksAgo, setWeeksAgo] = useState(0);
  const weekStart = addWeeks(startOfWeek(now), -weeksAgo);
  const groups = weeklyMuscleSets(sets, weekStart);
  const most = groups[0]?.sets ?? 0;

  return (
    <section aria-labelledby="muscle-sets" className="rounded-2xl bg-slate-900 p-3">
      <h2 id="muscle-sets" className="font-semibold text-slate-100">
        {strings.progress.muscleTitle}
      </h2>
      <p className="text-sm text-slate-400">{strings.progress.muscleHint}</p>
      <div className="my-1 flex items-center justify-between">
        <button
          type="button"
          className={navButton}
          aria-label={strings.progress.previousWeek}
          onClick={() => {
            setWeeksAgo(weeksAgo + 1);
          }}
        >
          <ChevronLeftIcon />
        </button>
        <p className="text-sm font-medium text-slate-200" aria-live="polite">
          {weeksAgo === 0
            ? strings.progress.thisWeek
            : strings.progress.weekOf(formatShortDate(weekStart))}
        </p>
        <button
          type="button"
          className={navButton}
          aria-label={strings.progress.nextWeek}
          disabled={weeksAgo === 0}
          onClick={() => {
            setWeeksAgo(weeksAgo - 1);
          }}
        >
          <ChevronRightIcon />
        </button>
      </div>
      {groups.length === 0 ? (
        <p className="pb-2 text-center text-sm text-slate-400">{strings.progress.muscleEmpty}</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {groups.map((group) => (
            <li
              key={group.muscleGroup}
              className="grid grid-cols-[6.5rem_minmax(0,1fr)_4.5rem] items-center gap-2 text-sm"
            >
              <span className="truncate text-slate-300">
                {strings.muscleGroups[group.muscleGroup]}
              </span>
              <span aria-hidden="true" className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                <span
                  className="block h-full rounded-full bg-emerald-400"
                  style={{ width: `${String((group.sets / most) * 100)}%` }}
                />
              </span>
              <span className="text-right font-semibold text-slate-100 tabular-nums">
                {strings.progress.muscleSets(group.sets)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
