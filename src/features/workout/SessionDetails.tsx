import { guard } from '@/components/guard';
import type { Workout } from '@/db/types';
import { useWeightFormat } from '@/features/settings/useWeightFormat';
import { parseDecimal } from '@/lib/format';
import { strings } from '@/lib/strings';
import { fromDisplayWeight } from '@/lib/units';
import { workoutActions } from './workoutActions';

const field =
  'rounded-xl bg-slate-900 p-3 text-base text-slate-100 placeholder:text-slate-500 focus:outline-2 focus:outline-emerald-400';

/** Notes and bodyweight of a workout, saved when each field loses focus. */
export function SessionDetails({ workout }: { workout: Workout }) {
  const weight = useWeightFormat();
  const stored = workout.bodyweightKg === undefined ? '' : weight.number(workout.bodyweightKg);

  const saveBodyweight = (input: HTMLInputElement) => {
    const text = input.value.trim();
    if (text === stored) return;
    const value = parseDecimal(text);
    if (text !== '' && (value === undefined || value <= 0)) {
      input.value = stored;
      return;
    }
    const kg = value === undefined ? undefined : fromDisplayWeight(value, weight.unit);
    void guard(workoutActions.setBodyweight(workout.id, kg));
  };

  return (
    <div className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-400">
        {strings.workout.notes}
        <textarea
          key={workout.id}
          defaultValue={workout.notes ?? ''}
          placeholder={strings.history.notesPlaceholder}
          rows={2}
          className={field}
          onBlur={(event) => {
            void guard(workoutActions.updateNotes(workout.id, event.target.value));
          }}
        />
      </label>
      <label className="flex flex-col gap-1 text-sm font-medium text-slate-400">
        {strings.workout.bodyweight(weight.unit)}
        <input
          key={`${workout.id}-${stored}`}
          defaultValue={stored}
          inputMode="decimal"
          enterKeyHint="done"
          className={`min-h-11 ${field}`}
          onBlur={(event) => {
            saveBodyweight(event.target);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
      </label>
    </div>
  );
}
