import { guard } from '@/components/guard';
import { CheckIcon, TrashIcon, TrophyIcon } from '@/components/icons';
import { NumberStepper } from '@/components/NumberStepper';
import type { SetMeasure, SetType, WorkoutSet } from '@/db/types';
import { REPS_STEP, SECONDS_STEP } from '@/features/settings/defaults';
import { usePreferencesStore } from '@/features/settings/preferencesStore';
import { useWeightFormat } from '@/features/settings/useWeightFormat';
import { formatWeight } from '@/lib/format';
import type { RecordKind } from '@/lib/personalRecords';
import { strings } from '@/lib/strings';
import { fromDisplayWeight, WEIGHT_STEP } from '@/lib/units';
import { primeAudio } from './alerts';
import { useRestTimerStore } from './restTimerStore';
import { describeSet, rpeLabel } from './setBadges';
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
  /** Rest of this exercise, when it overrides the default. */
  restSeconds?: number | undefined;
  /** Personal records this set is setting right now (trophy badge). */
  recordKinds?: readonly RecordKind[] | undefined;
  /** `time`: the second number is seconds held instead of reps. */
  measure?: SetMeasure | undefined;
}

const BADGE_COLORS: Record<SetType, string> = {
  normal: 'bg-slate-800 text-slate-300',
  warmup: 'bg-amber-300 text-slate-950',
  dropset: 'bg-violet-300 text-slate-950',
  failure: 'bg-rose-300 text-slate-950',
};

export function SetRow({
  set,
  index,
  onOpenActions,
  onDelete,
  startsRestTimer = true,
  restSeconds,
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
  const defaultRest = usePreferencesStore((state) => state.restSeconds);
  const weight = useWeightFormat();
  const swipe = useSwipeToDelete(() => {
    onDelete(set, index);
  });

  const toggleCompleted = () => {
    const completed = !set.completed;
    if (completed && startsRestTimer) {
      // The tap is the user gesture browsers require before playing sound later.
      primeAudio();
      startRest(restSeconds ?? defaultRest);
    }
    void guard(workoutActions.updateSet(set.id, { completed }));
  };

  const description = describeSet(set);
  const badge = strings.workout.setTypeBadges[set.type];
  const rpe = rpeLabel(set.rpe);
  const options = strings.workout.setOptions(index);
  const optionsLabel = [description ? `${options} (${description})` : options, recordLabel]
    .filter(Boolean)
    .join('. ');

  return (
    <li className="relative touch-pan-y overflow-hidden rounded-lg" {...swipe.handlers}>
      {swipe.offset < 0 && (
        <div
          aria-hidden="true"
          className="absolute inset-0 flex items-center justify-end gap-1 bg-rose-600 pr-4 font-semibold text-white"
        >
          <TrashIcon width={20} height={20} /> {strings.workout.swipeToDelete}
        </div>
      )}
      <div
        className={`relative grid grid-cols-[2.75rem_minmax(0,1fr)_3.25rem] items-center gap-x-2 gap-y-1 rounded-lg p-1 ${swipe.offset === 0 ? 'transition-[transform,background-color]' : ''} ${set.completed ? 'bg-emerald-950' : 'bg-slate-900'}`}
        style={
          swipe.offset === 0 ? undefined : { transform: `translateX(${String(swipe.offset)}px)` }
        }
      >
        <button
          type="button"
          className={`col-start-1 row-start-1 flex size-11 items-center justify-center rounded-lg text-base font-bold focus-visible:outline-2 focus-visible:outline-emerald-400 ${isRecord ? 'record-pop bg-slate-800 text-amber-300' : BADGE_COLORS[set.type]}`}
          aria-label={optionsLabel}
          title={recordLabel}
          onClick={() => {
            onOpenActions(set, index);
          }}
        >
          {isRecord ? <TrophyIcon /> : badge || index}
        </button>
        <div aria-hidden="true" className="col-start-1 row-start-2 text-center leading-tight">
          {isRecord && badge && <p className="text-xs font-bold text-slate-300">{badge}</p>}
          {rpe && <p className="text-[0.65rem] font-semibold text-sky-300">{rpe}</p>}
        </div>
        <div className="col-start-2 row-start-1">
          <NumberStepper
            value={weight.value(set.weightKg)}
            step={WEIGHT_STEP[weight.unit]}
            decimal
            format={formatWeight}
            suffix={weight.unit}
            label={strings.workout.weightLabel(index, weight.unit)}
            onChange={(value) => {
              const weightKg = fromDisplayWeight(value, weight.unit);
              void guard(workoutActions.updateSet(set.id, { weightKg }));
            }}
            onStep={(delta) => void guard(workoutActions.stepWeight(set.id, delta, weight.unit))}
          />
        </div>
        <div className="col-start-2 row-start-2">
          <NumberStepper
            value={set.reps}
            step={timed ? SECONDS_STEP : REPS_STEP}
            suffix={timed ? strings.workout.units.seconds : strings.workout.units.reps}
            label={timed ? strings.workout.secondsLabel(index) : strings.workout.repsLabel(index)}
            onChange={(reps) => void guard(workoutActions.updateSet(set.id, { reps }))}
            onStep={(delta) => void guard(workoutActions.stepReps(set.id, delta))}
          />
        </div>
        <button
          type="button"
          aria-pressed={set.completed}
          aria-label={
            set.completed ? strings.workout.markUndone(index) : strings.workout.markDone(index)
          }
          className={`col-start-3 row-span-2 row-start-1 flex h-full min-h-11 items-center justify-center rounded-lg focus-visible:outline-2 focus-visible:outline-emerald-400 ${set.completed ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-400'}`}
          onClick={toggleCompleted}
        >
          <CheckIcon />
        </button>
      </div>
    </li>
  );
}
