import { useMemo, useState } from 'react';
import { ChevronLeftIcon, ChevronRightIcon } from '@/components/icons';
import { dayKey, monthGrid } from '@/lib/calendar';
import { formatMonth } from '@/lib/dates';
import { strings } from '@/lib/strings';

interface MonthCalendarProps {
  workoutTimes: readonly number[];
  now: number;
}

/** Month view (Monday first) highlighting the days with a workout. */
export function MonthCalendar({ workoutTimes, now }: MonthCalendarProps) {
  const today = new Date(now);
  const [cursor, setCursor] = useState({ year: today.getFullYear(), month: today.getMonth() });
  const trained = useMemo(() => new Set(workoutTimes.map(dayKey)), [workoutTimes]);
  const todayKey = dayKey(now);
  const monthLabel = formatMonth(new Date(cursor.year, cursor.month, 1).getTime());
  const isCurrentMonth = cursor.year === today.getFullYear() && cursor.month === today.getMonth();

  const move = (delta: number) => {
    setCursor(({ year, month }) => {
      const date = new Date(year, month + delta, 1);
      return { year: date.getFullYear(), month: date.getMonth() };
    });
  };

  const navButton =
    'flex size-11 items-center justify-center rounded-lg text-xl text-slate-300 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-30';

  return (
    <section
      aria-label={strings.progress.calendarLabel(monthLabel)}
      className="rounded-2xl bg-slate-900 p-3"
    >
      <div className="mb-2 flex items-center justify-between">
        <button
          type="button"
          className={navButton}
          aria-label={strings.progress.previousMonth}
          onClick={() => {
            move(-1);
          }}
        >
          <ChevronLeftIcon />
        </button>
        <h2 className="font-semibold text-slate-100" aria-live="polite">
          {monthLabel}
        </h2>
        <button
          type="button"
          className={navButton}
          aria-label={strings.progress.nextMonth}
          disabled={isCurrentMonth}
          onClick={() => {
            move(1);
          }}
        >
          <ChevronRightIcon />
        </button>
      </div>
      <div
        className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-400"
        aria-hidden="true"
      >
        {strings.progress.weekdays.map((day) => (
          <span key={day}>{day}</span>
        ))}
      </div>
      <ol className="mt-1 grid grid-cols-7 gap-1">
        {monthGrid(cursor.year, cursor.month)
          .flat()
          .map((cell, index) => {
            if (!cell) return <li key={`empty-${String(index)}`} aria-hidden="true" />;
            const isTrained = trained.has(cell.key);
            const isToday = cell.key === todayKey;
            return (
              <li
                key={cell.key}
                aria-label={strings.progress.dayLabel(cell.day, isTrained)}
                aria-current={isToday ? 'date' : undefined}
                className={`flex aspect-square items-center justify-center rounded-full text-sm tabular-nums ${isTrained ? 'bg-emerald-500 font-bold text-slate-950' : 'text-slate-400'} ${isToday ? 'ring-2 ring-sky-400' : ''}`}
              >
                {cell.day}
              </li>
            );
          })}
      </ol>
    </section>
  );
}
