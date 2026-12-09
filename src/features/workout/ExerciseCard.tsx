import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { useToastStore } from '@/components/toastStore';
import type { RoutineItem, UUID, WorkoutSet } from '@/db/types';
import { MuscleGroupSelect } from '@/features/exercises/MuscleGroupSelect';
import { usePreferencesStore } from '@/features/settings/preferencesStore';
import type { RecordKind } from '@/lib/personalRecords';
import { strings } from '@/lib/strings';
import { useExercise } from './hooks';
import { LastSessionSummary } from './LastSessionSummary';
import { SetRow } from './SetRow';
import { workoutActions } from './workoutActions';

interface ExerciseCardProps {
  workoutId: UUID;
  exerciseId: UUID;
  sets: WorkoutSet[];
  now: number;
  /** `active`: live workout (rest timer, last time). `edit`: past workout. */
  mode?: 'active' | 'edit';
  /** Targets from the routine the workout was started from. */
  target?: RoutineItem | undefined;
  /** setId -> personal records being set (live workout only). */
  liveRecords?: ReadonlyMap<string, RecordKind[]> | undefined;
  /** Exercise ids in the order shown, to move this one up or down. */
  shownOrder?: readonly UUID[];
  /** Picker that replaces this exercise with another one. */
  replacePath?: string;
}

type Sheet = { kind: 'exercise' } | { kind: 'set'; set: WorkoutSet; index: number } | null;

export function ExerciseCard({
  workoutId,
  exerciseId,
  sets,
  now,
  mode = 'active',
  target,
  liveRecords,
  shownOrder,
  replacePath,
}: ExerciseCardProps) {
  const navigate = useNavigate();
  const exercise = useExercise(exerciseId);
  const position = shownOrder?.indexOf(exerciseId) ?? -1;
  const move = (direction: -1 | 1) => {
    if (shownOrder) void workoutActions.moveExercise(workoutId, shownOrder, exerciseId, direction);
  };
  const unit = usePreferencesStore((state) => state.weightUnit);
  const showToast = useToastStore((state) => state.show);

  const deleteSet = (set: WorkoutSet, index: number) => {
    void workoutActions.deleteSet(set.id).then(() => {
      showToast({
        message: strings.workout.setDeleted(index),
        actionLabel: strings.toast.undo,
        onAction: () => void workoutActions.restoreSet(set.id),
      });
    });
  };
  const [sheet, setSheet] = useState<Sheet>(null);
  const closeSheet = useCallback(() => {
    setSheet(null);
  }, []);

  const name = exercise?.name ?? strings.common.loading;
  const timed = exercise?.measure === 'time';

  return (
    <section className="rounded-2xl bg-slate-900 p-2.5" aria-label={name}>
      <header className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="truncate text-lg font-semibold text-slate-100">{name}</h2>
          {target?.targetSets !== undefined && (
            <p className="text-sm text-sky-300">
              {strings.workout.target(
                target.targetReps
                  ? `${String(target.targetSets)} × ${target.targetReps}${timed ? ' s' : ''}`
                  : String(target.targetSets),
              )}
            </p>
          )}
          {mode === 'active' && (
            <LastSessionSummary
              exerciseId={exerciseId}
              workoutId={workoutId}
              now={now}
              timed={timed}
            />
          )}
        </div>
        <button
          type="button"
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-2xl text-slate-400 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
          aria-label={strings.workout.exerciseOptions(name)}
          onClick={() => {
            setSheet({ kind: 'exercise' });
          }}
        >
          ⋯
        </button>
      </header>

      <div
        className="grid grid-cols-[1.75rem_minmax(0,1.4fr)_minmax(0,1fr)_2.75rem] gap-1.5 px-1 text-center text-xs font-medium tracking-wide text-slate-400 uppercase"
        aria-hidden="true"
      >
        <span>#</span>
        <span>{unit}</span>
        <span>{timed ? strings.workout.columns.seconds : strings.workout.columns.reps}</span>
        <span>✓</span>
      </div>
      <ol className="flex flex-col gap-1">
        {sets.map((set, position) => (
          <SetRow
            key={set.id}
            measure={exercise?.measure}
            set={set}
            index={position + 1}
            startsRestTimer={mode === 'active'}
            recordKinds={liveRecords?.get(set.id)}
            onOpenActions={(selected, index) => {
              setSheet({ kind: 'set', set: selected, index });
            }}
            onDelete={deleteSet}
          />
        ))}
      </ol>

      <div className="mt-2 grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2">
        <Button
          variant="ghost"
          disabled={sets.length <= 1}
          aria-label={strings.workout.removeLastSetLabel}
          onClick={() => {
            const last = sets.at(-1);
            if (last) deleteSet(last, sets.length);
          }}
        >
          − {strings.workout.removeSet}
        </Button>
        <Button variant="ghost" onClick={() => void workoutActions.addSet(workoutId, exerciseId)}>
          + {strings.workout.addSet}
        </Button>
      </div>

      <BottomSheet open={sheet?.kind === 'exercise'} title={name} onClose={closeSheet}>
        <div className="flex flex-col gap-2">
          {shownOrder && shownOrder.length > 1 && (
            <div className="grid grid-cols-2 gap-2">
              {/* The sheet stays open so the exercise can be moved several places. */}
              <Button
                variant="secondary"
                disabled={position <= 0}
                onClick={() => {
                  move(-1);
                }}
              >
                ↑ {strings.workout.moveExerciseUp}
              </Button>
              <Button
                variant="secondary"
                disabled={position === -1 || position >= shownOrder.length - 1}
                onClick={() => {
                  move(1);
                }}
              >
                ↓ {strings.workout.moveExerciseDown}
              </Button>
            </div>
          )}
          {exercise && (
            <>
              <Button
                variant="secondary"
                block
                onClick={() => {
                  void workoutActions.setExerciseMeasure(exercise.id, timed ? 'reps' : 'time');
                }}
              >
                {timed ? strings.workout.measureReps : strings.workout.measureTime}
              </Button>
              <p className="text-center text-sm text-slate-400">{strings.workout.measureHint}</p>
              <MuscleGroupSelect
                value={exercise.muscleGroup}
                onChange={(group) => {
                  void workoutActions.setExerciseMuscleGroup(exercise.id, group);
                }}
              />
              <p className="text-center text-sm text-slate-400">{strings.workout.categoryHint}</p>
            </>
          )}
          {replacePath && (
            <>
              <Button
                variant="secondary"
                block
                onClick={() => {
                  closeSheet();
                  void navigate(replacePath);
                }}
              >
                ⇄ {strings.workout.replaceExercise}
              </Button>
              <p className="text-center text-sm text-slate-400">{strings.workout.replaceHint}</p>
            </>
          )}
          <Button
            variant="danger"
            block
            onClick={() => {
              closeSheet();
              void workoutActions.removeExercise(workoutId, exerciseId);
            }}
          >
            {strings.workout.removeExercise}
          </Button>
          <Button variant="secondary" block onClick={closeSheet}>
            {strings.common.cancel}
          </Button>
        </div>
      </BottomSheet>

      <BottomSheet
        open={sheet?.kind === 'set'}
        title={sheet?.kind === 'set' ? `${name} · ${strings.workout.setLabel(sheet.index)}` : ''}
        onClose={closeSheet}
      >
        {sheet?.kind === 'set' && (
          <div className="flex flex-col gap-2">
            <Button
              variant="secondary"
              block
              onClick={() => {
                closeSheet();
                void workoutActions.duplicateSet(sheet.set.id);
              }}
            >
              {strings.workout.duplicateSet}
            </Button>
            <Button
              variant="danger"
              block
              onClick={() => {
                closeSheet();
                deleteSet(sheet.set, sheet.index);
              }}
            >
              {strings.workout.deleteSet}
            </Button>
            <Button variant="ghost" block onClick={closeSheet}>
              {strings.common.cancel}
            </Button>
          </div>
        )}
      </BottomSheet>
    </section>
  );
}
