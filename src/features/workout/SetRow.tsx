import { NumberStepper } from '@/components/NumberStepper';
import type { SetMeasure, WorkoutSet } from '@/db/types';
import { REPS_STEP, SECONDS_STEP } from '@/features/settings/defaults';
import { useWeightFormat } from '@/features/settings/useWeightFormat';
import { formatWeight } from '@/lib/format';
import { fromDisplayWeight, WEIGHT_STEP } from '@/lib/units';
import type { RecordKind } from '@/lib/personalRecords';
import { strings } from '@/lib/strings';
import { primeAudio } from './alerts';
import { useRestTimerStore } from './restTimerStore';
import { useSwipeToDelete } from './useSwipeToDelete';
import { workoutActions } from './workoutActions';

interface SetRowProps {
  set: WorkoutSet;
  /** 1-based position shown to the user. */
  index: number;
  onOpenActions: (set: WorkoutSet, index: number) => void;
  /** Swiping the row to the left deletes the set (the sheet offers the same). */
  onDelete: (set: WorkoutSet, index: number) => void;
  /** Completing the set starts the rest timer (only during a live workout). */
  startsRestTimer?: boolean;
  /** Personal records this set is setting right now (🏆 badge). */
  recordKinds?: readonly RecordKind[] | undefined;
  /** `time`: the second number is seconds held instead of reps. */
  measure?: SetMeasure | undefined;
}

export function SetRow({
  set,
  index,
  onOpenActions,
  onDelete,
  startsRestTimer = true,
  recordKinds,
  measure = 'reps',
}: SetRowProps) {
  const timed = measure === 'time';
  const isRecord = recordKinds !== undefined && recordKinds.length > 0;
  const recordLabel = isRecord
    ? strings.progress.recordBadge(
        recordKinds.map((kind) => strings.progress.recordKinds[kind].toLowerCase()).join(', '),
      )
    : undefined;
  const startRest = useRestTimerStore((state) => state.start);
  const weight = useWeightFormat();
  const swipe = useSwipeToDelete(() => {
    onDelete(set, index);
  });

  const toggleCompleted = async () => {
    const completed = !set.completed;
    if (completed && startsRestTimer) {
      // The tap is the user gesture browsers require before playing sound later.
      primeAudio();
      startRest();
    }
    await workoutActions.updateSet(set.id, { completed });
  };

  return (
    <li className="relative touch-pan-y overflow-hidden rounded-lg" {...swipe.handlers}>
      {swipe.offset < 0 && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-end bg-rose-600 pr-4 font-semibold text-white"
        >
          🗑 {strings.workout.swipeToDelete}
        </div>
      )}
      <div
        className={`relative grid grid-cols-[1.75rem_minmax(0,1.4fr)_minmax(0,1fr)_2.75rem] items-center gap-1.5 rounded-lg px-1 py-1 ${swipe.offset === 0 ? 'transition-[transform,background-color]' : ''} ${set.completed ? 'bg-emerald-950' : 'bg-slate-900'}`}
        style={
          swipe.offset === 0 ? undefined : { transform: `translateX(${String(swipe.offset)}px)` }
        }
      >
        <button
          type="button"
          className="flex h-11 w-7 items-center justify-center rounded-md text-sm font-semibold text-slate-400 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
          aria-label={
            recordLabel
              ? `${strings.workout.setOptions(index)}. ${recordLabel}`
              : strings.workout.setOptions(index)
          }
          title={recordLabel}
          onClick={() => {
            onOpenActions(set, index);
          }}
        >
          {isRecord ? <span className="text-base">🏆</span> : index}
        </button>
        <NumberStepper
          value={weight.value(set.weightKg)}
          step={WEIGHT_STEP[weight.unit]}
          decimal
          format={formatWeight}
          label={strings.workout.weightLabel(index, weight.unit)}
          onChange={(value) =>
            void workoutActions.updateSet(set.id, {
              weightKg: fromDisplayWeight(value, weight.unit),
            })
          }
          onStep={(delta) => void workoutActions.stepWeight(set.id, delta, weight.unit)}
        />
        <NumberStepper
          value={set.reps}
          step={timed ? SECONDS_STEP : REPS_STEP}
          label={timed ? strings.workout.secondsLabel(index) : strings.workout.repsLabel(index)}
          onChange={(reps) => void workoutActions.updateSet(set.id, { reps })}
          onStep={(delta) => void workoutActions.stepReps(set.id, delta)}
        />
        <button
          type="button"
          aria-pressed={set.completed}
          aria-label={
            set.completed ? strings.workout.markUndone(index) : strings.workout.markDone(index)
          }
          className={`flex size-11 items-center justify-center rounded-lg text-xl font-bold focus-visible:outline-2 focus-visible:outline-emerald-400 ${set.completed ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'}`}
          onClick={() => void toggleCompleted()}
        >
          ✓
        </button>
      </div>
    </li>
  );
}
