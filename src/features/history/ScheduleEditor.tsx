import { useState } from 'react';
import { Button } from '@/components/Button';
import { guard } from '@/components/guard';
import { useToastStore } from '@/components/toastStore';
import type { Workout } from '@/db/types';
import { workoutActions } from '@/features/workout/workoutActions';
import { fromDateTimeInput, toDateTimeInput } from '@/lib/dates';
import { parseDecimal } from '@/lib/format';
import { strings } from '@/lib/strings';
import { activeDurationMs } from '@/lib/workoutTime';

const MAX_MINUTES = 24 * 60;

const field =
  'min-h-11 w-full min-w-0 rounded-xl bg-slate-800 px-3 text-base text-slate-100 focus:outline-2 focus:outline-emerald-400';

/** Corrects when a past workout happened and how long it took. */
export function ScheduleEditor({ workout }: { workout: Workout }) {
  const showToast = useToastStore((state) => state.show);
  const durationMs = activeDurationMs(workout, workout.endedAt ?? workout.startedAt);
  const originalDate = toDateTimeInput(workout.startedAt);
  const originalMinutes = String(Math.round(durationMs / 60_000));
  const [date, setDate] = useState(originalDate);
  const [minutes, setMinutes] = useState(originalMinutes);
  const [openedAt] = useState(() => Date.now()); // Latest start allowed.

  const startedAt = date === originalDate ? workout.startedAt : fromDateTimeInput(date);
  const parsed = parseDecimal(minutes);
  const valid =
    startedAt !== undefined &&
    startedAt <= openedAt &&
    parsed !== undefined &&
    parsed >= 0 &&
    parsed <= MAX_MINUTES;
  const changed = date !== originalDate || minutes !== originalMinutes;

  const save = () => {
    if (!valid) return;
    const schedule = {
      startedAt,
      durationMs: minutes === originalMinutes ? durationMs : Math.round(parsed) * 60_000,
    };
    void guard(
      workoutActions.updateSchedule(workout.id, schedule).then(() => {
        showToast({ message: strings.history.scheduleSaved });
      }),
    );
  };

  return (
    <details className="rounded-2xl bg-slate-900 px-3">
      <summary className="flex min-h-12 cursor-pointer items-center font-semibold text-slate-200 focus-visible:outline-2 focus-visible:outline-emerald-400">
        {strings.workout.schedule}
      </summary>
      <form
        className="flex flex-col gap-3 pb-3"
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
      >
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-300">
          {strings.workout.date}
          <input
            type="datetime-local"
            value={date}
            max={toDateTimeInput(openedAt)}
            onChange={(event) => {
              setDate(event.target.value);
            }}
            className={field}
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-slate-300">
          {strings.workout.durationMinutes}
          <input
            inputMode="numeric"
            value={minutes}
            onChange={(event) => {
              setMinutes(event.target.value);
            }}
            className={field}
          />
        </label>
        <Button type="submit" variant="secondary" block disabled={!valid || !changed}>
          {strings.common.save}
        </Button>
      </form>
    </details>
  );
}
