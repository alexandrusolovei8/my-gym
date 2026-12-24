import { Link } from 'react-router-dom';
import { guard } from '@/components/guard';
import { ArrowDownIcon, ArrowUpIcon, CloseIcon, SwapIcon } from '@/components/icons';
import { NumberStepper } from '@/components/NumberStepper';
import { useToastStore } from '@/components/toastStore';
import type { RoutineItem, UUID } from '@/db/types';
import { useExercise } from '@/features/workout/hooks';
import { strings } from '@/lib/strings';
import { routineActions } from './routineActions';

interface RoutineItemRowProps {
  routineId: UUID;
  item: RoutineItem;
  isFirst: boolean;
  isLast: boolean;
}

const iconButton =
  'flex size-11 shrink-0 items-center justify-center rounded-lg text-xl text-slate-300 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-30';

export function RoutineItemRow({ routineId, item, isFirst, isLast }: RoutineItemRowProps) {
  const exercise = useExercise(item.exerciseId);
  const name = exercise?.name ?? strings.common.loading;
  const timed = exercise?.measure === 'time';
  const showToast = useToastStore((state) => state.show);

  const move = (direction: -1 | 1) =>
    void guard(routineActions.moveExercise(routineId, item.exerciseId, direction));

  const remove = () => {
    void guard(
      routineActions.removeExercise(routineId, item.exerciseId).then((removed) => {
        if (!removed) return;
        showToast({
          message: strings.routines.removed(name),
          actionLabel: strings.toast.undo,
          onAction: () => void guard(routineActions.restoreItem(routineId, removed)),
        });
      }),
    );
  };

  return (
    <li className="rounded-2xl bg-slate-900 p-2.5">
      <div className="flex items-center gap-1">
        <h2 className="min-w-0 flex-1 truncate pl-1 font-semibold text-slate-100">{name}</h2>
        <button
          type="button"
          className={iconButton}
          aria-label={strings.routines.moveUp(name)}
          disabled={isFirst}
          onClick={() => {
            move(-1);
          }}
        >
          <ArrowUpIcon />
        </button>
        <button
          type="button"
          className={iconButton}
          aria-label={strings.routines.moveDown(name)}
          disabled={isLast}
          onClick={() => {
            move(1);
          }}
        >
          <ArrowDownIcon />
        </button>
        <Link
          to={`/routines/${routineId}/replace/${item.exerciseId}`}
          className={iconButton}
          aria-label={strings.routines.replace(name)}
        >
          <SwapIcon />
        </Link>
        <button
          type="button"
          className={`${iconButton} text-rose-400`}
          aria-label={strings.routines.remove(name)}
          onClick={remove}
        >
          <CloseIcon />
        </button>
      </div>
      <div className="mt-2 grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] items-end gap-3">
        <div>
          <p className="mb-1 text-xs font-medium text-slate-400 uppercase" aria-hidden="true">
            {strings.routines.targetSets}
          </p>
          <NumberStepper
            value={item.targetSets ?? 1}
            min={1}
            step={1}
            label={strings.routines.targetSetsLabel(name)}
            onChange={(targetSets) =>
              void guard(routineActions.setTargets(routineId, item.exerciseId, { targetSets }))
            }
            onStep={(delta) =>
              void guard(routineActions.stepTargetSets(routineId, item.exerciseId, delta))
            }
          />
        </div>
        <label className="flex flex-col text-xs font-medium text-slate-400 uppercase">
          <span className="mb-1">
            {timed ? strings.routines.targetSeconds : strings.routines.targetReps}
          </span>
          <input
            key={item.targetReps ?? ''}
            defaultValue={item.targetReps ?? ''}
            placeholder={
              timed
                ? strings.routines.targetSecondsPlaceholder
                : strings.routines.targetRepsPlaceholder
            }
            aria-label={
              timed
                ? strings.routines.targetSecondsLabel(name)
                : strings.routines.targetRepsLabel(name)
            }
            className="min-h-11 rounded-lg bg-slate-800 px-3 text-center text-lg font-semibold text-slate-100 normal-case placeholder:text-slate-600 focus:outline-2 focus:outline-emerald-400"
            onBlur={(event) => {
              const targetReps = event.target.value;
              void guard(routineActions.setTargets(routineId, item.exerciseId, { targetReps }));
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
          />
        </label>
      </div>
    </li>
  );
}
