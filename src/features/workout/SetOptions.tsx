import { Button } from '@/components/Button';
import { guard } from '@/components/guard';
import { useToastStore } from '@/components/toastStore';
import { SET_TYPES, type WorkoutSet } from '@/db/types';
import { formatWeight } from '@/lib/format';
import { strings } from '@/lib/strings';
import { workoutActions } from './workoutActions';

/** 6 to 10 in half points: below 6 the estimate means little. */
const RPE_VALUES = [6, 6.5, 7, 7.5, 8, 8.5, 9, 9.5, 10];

const chip = (active: boolean) =>
  `min-h-11 rounded-lg text-sm font-semibold focus-visible:outline-2 focus-visible:outline-emerald-400 ${active ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-200'}`;

interface SetOptionsProps {
  /** The set as stored right now (the sheet stays open while it changes). */
  set: WorkoutSet;
  onDuplicate: () => void;
  onDelete: () => void;
  onClose: () => void;
}

/** Content of a set's bottom sheet: type, effort and actions. */
export function SetOptions({ set, onDuplicate, onDelete, onClose }: SetOptionsProps) {
  const showToast = useToastStore((state) => state.show);

  const applyWeight = () => {
    onClose();
    void guard(
      workoutActions.applyWeightToRest(set.id).then((previous) => {
        showToast(
          previous.length === 0
            ? { message: strings.workout.weightNotApplied }
            : {
                message: strings.workout.weightApplied(previous.length),
                actionLabel: strings.toast.undo,
                onAction: () => void guard(workoutActions.restoreWeights(previous)),
              },
        );
      }),
    );
  };

  return (
    <div className="flex flex-col gap-4">
      <fieldset>
        <legend className="mb-1 text-sm font-medium text-slate-300">
          {strings.workout.setType}
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {SET_TYPES.map((type) => (
            <button
              key={type}
              type="button"
              aria-pressed={set.type === type}
              className={chip(set.type === type)}
              onClick={() => void guard(workoutActions.updateSet(set.id, { type }))}
            >
              {strings.workout.setTypeBadges[type] && (
                <span aria-hidden="true" className="mr-1.5 font-bold">
                  {strings.workout.setTypeBadges[type]} ·
                </span>
              )}
              {strings.workout.setTypes[type]}
            </button>
          ))}
        </div>
        <p className="mt-1 text-sm text-slate-400">{strings.workout.warmupHint}</p>
      </fieldset>

      <fieldset>
        <legend className="mb-1 text-sm font-medium text-slate-300">{strings.workout.rpe}</legend>
        <div className="grid grid-cols-5 gap-1.5">
          <button
            type="button"
            aria-pressed={set.rpe === undefined}
            aria-label={strings.workout.rpeNone}
            className={chip(set.rpe === undefined)}
            onClick={() => void guard(workoutActions.setRpe(set.id, undefined))}
          >
            —
          </button>
          {RPE_VALUES.map((rpe) => (
            <button
              key={rpe}
              type="button"
              aria-pressed={set.rpe === rpe}
              aria-label={strings.workout.rpeBadge(formatWeight(rpe))}
              className={chip(set.rpe === rpe)}
              onClick={() => void guard(workoutActions.setRpe(set.id, rpe))}
            >
              {formatWeight(rpe)}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="flex flex-col gap-2">
        <Button variant="secondary" block onClick={applyWeight}>
          {strings.workout.applyWeight}
        </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" onClick={onDuplicate}>
            {strings.workout.duplicateSet}
          </Button>
          <Button variant="danger" onClick={onDelete}>
            {strings.workout.deleteSet}
          </Button>
        </div>
        <Button variant="ghost" block onClick={onClose}>
          {strings.common.close}
        </Button>
      </div>
    </div>
  );
}
