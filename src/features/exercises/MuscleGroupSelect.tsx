import { useId } from 'react';
import { MUSCLE_GROUPS, isMuscleGroup, type MuscleGroup } from '@/db/types';
import { strings } from '@/lib/strings';

interface MuscleGroupSelectProps {
  value: MuscleGroup;
  onChange: (group: MuscleGroup) => void;
}

/** Labelled native select for an exercise's category (muscle group). */
export function MuscleGroupSelect({ value, onChange }: MuscleGroupSelectProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-slate-300">
        {strings.exercisePicker.categoryLabel}
      </label>
      <select
        id={id}
        className="min-h-11 rounded-xl bg-slate-800 px-3 text-base text-slate-100 focus:outline-2 focus:outline-emerald-400"
        value={value}
        onChange={(event) => {
          if (isMuscleGroup(event.target.value)) onChange(event.target.value);
        }}
      >
        {MUSCLE_GROUPS.map((group) => (
          <option key={group} value={group}>
            {strings.muscleGroups[group]}
          </option>
        ))}
      </select>
    </div>
  );
}
