import { useCallback, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { guard } from '@/components/guard';
import {
  ArrowDownIcon,
  ArrowUpIcon,
  ChartIcon,
  MoreIcon,
  SwapIcon,
  TimerIcon,
} from '@/components/icons';
import { useToastStore } from '@/components/toastStore';
import type { RoutineItem, UUID, WorkoutSet } from '@/db/types';
import { MuscleGroupSelect } from '@/features/exercises/MuscleGroupSelect';
import { usePreferencesStore } from '@/features/settings/preferencesStore';
import type { RecordKind } from '@/lib/personalRecords';
import { strings } from '@/lib/strings';
import { useExercise } from './hooks';
import { LastSessionSummary } from './LastSessionSummary';
import { RestSelect } from './RestSelect';
import { SetOptions } from './SetOptions';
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

type Sheet = { kind: 'exercise' } | { kind: 'set'; setId: UUID } | null;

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
  const location = useLocation();
  const exercise = useExercise(exerciseId);
  const position = shownOrder?.indexOf(exerciseId) ?? -1;
  const move = (direction: -1 | 1) => {
    if (shownOrder) {
      void guard(workoutActions.moveExercise(workoutId, shownOrder, exerciseId, direction));
    }
  };
  const showToast = useToastStore((state) => state.show);

  const defaultRest = usePreferencesStore((state) => state.restSeconds);

  const deleteSet = (set: WorkoutSet, index: number) => {
    void guard(
      workoutActions.deleteSet(set.id).then(() => {
        showToast({
          message: strings.workout.setDeleted(index),
          actionLabel: strings.toast.undo,
          onAction: () => void guard(workoutActions.restoreSet(set.id)),
        });
      }),
    );
  };
  const [sheet, setSheet] = useState<Sheet>(null);
  const closeSheet = useCallback(() => {
    setSheet(null);
  }, []);

  const name = exercise?.name ?? strings.common.loading;
  const timed = exercise?.measure === 'time';

  const removeExercise = () => {
    closeSheet();
    void guard(
      workoutActions.removeExercise(workoutId, exerciseId).then((setIds) => {
        showToast({
          message: strings.workout.exerciseRemoved(name),
          actionLabel: strings.toast.undo,
          onAction: () => void guard(workoutActions.restoreSets(setIds)),
        });
      }),
    );
  };

  const selectedIndex = sheet?.kind === 'set' ? sets.findIndex((s) => s.id === sheet.setId) : -1;
  const selectedSet = sets[selectedIndex];

  return (
    <section className="rounded-2xl bg-slate-900 p-2.5" aria-label={name}>
      <header className="mb-2 flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-slate-100">
            {/* Opens this exercise's history; the back arrow returns here. */}
            <Link
              to={`/progress/${exerciseId}`}
              state={{ from: location.pathname }}
              aria-label={name}
              title={strings.workout.showProgress(name)}
              className="flex min-h-11 max-w-full items-center gap-1.5 rounded-lg focus-visible:outline-2 focus-visible:outline-emerald-400"
            >
              <span className="truncate">{name}</span>
              <ChartIcon width={16} height={16} className="shrink-0 text-emerald-400" />
            </Link>
          </h2>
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
          <MoreIcon />
        </button>
      </header>

      <ol className="flex flex-col gap-1">
        {sets.map((set, position) => (
          <SetRow
            key={set.id}
            measure={exercise?.measure}
            set={set}
            index={position + 1}
            startsRestTimer={mode === 'active'}
            restSeconds={exercise?.restSeconds}
            recordKinds={liveRecords?.get(set.id)}
            onOpenActions={(selected) => {
              setSheet({ kind: 'set', setId: selected.id });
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
        <Button
          variant="ghost"
          onClick={() => void guard(workoutActions.addSet(workoutId, exerciseId))}
        >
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
                <ArrowUpIcon width={18} height={18} /> {strings.workout.moveExerciseUp}
              </Button>
              <Button
                variant="secondary"
                disabled={position === -1 || position >= shownOrder.length - 1}
                onClick={() => {
                  move(1);
                }}
              >
                <ArrowDownIcon width={18} height={18} /> {strings.workout.moveExerciseDown}
              </Button>
            </div>
          )}
          {exercise && (
            <>
              <Button
                variant="secondary"
                block
                onClick={() => {
                  const measure = timed ? 'reps' : 'time';
                  void guard(workoutActions.setExerciseMeasure(exercise.id, measure));
                }}
              >
                <TimerIcon width={20} height={20} />
                {timed ? strings.workout.measureReps : strings.workout.measureTime}
              </Button>
              <p className="text-center text-sm text-slate-400">{strings.workout.measureHint}</p>
              <MuscleGroupSelect
                value={exercise.muscleGroup}
                onChange={(group) => {
                  void guard(workoutActions.setExerciseMuscleGroup(exercise.id, group));
                }}
              />
              <p className="text-center text-sm text-slate-400">{strings.workout.categoryHint}</p>
              <RestSelect
                label={strings.rest.exerciseLabel}
                value={exercise.restSeconds}
                fallback={defaultRest}
                onChange={(seconds) => {
                  void guard(workoutActions.setExerciseRest(exercise.id, seconds));
                }}
              />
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
                <SwapIcon width={20} height={20} /> {strings.workout.replaceExercise}
              </Button>
              <p className="text-center text-sm text-slate-400">{strings.workout.replaceHint}</p>
            </>
          )}
          <Button variant="danger" block onClick={removeExercise}>
            {strings.workout.removeExercise}
          </Button>
          <Button variant="secondary" block onClick={closeSheet}>
            {strings.common.cancel}
          </Button>
        </div>
      </BottomSheet>

      <BottomSheet
        open={selectedSet !== undefined}
        title={selectedSet ? `${name} · ${strings.workout.setLabel(selectedIndex + 1)}` : ''}
        onClose={closeSheet}
      >
        {selectedSet && (
          <SetOptions
            set={selectedSet}
            onClose={closeSheet}
            onDuplicate={() => {
              closeSheet();
              void guard(workoutActions.duplicateSet(selectedSet.id));
            }}
            onDelete={() => {
              closeSheet();
              deleteSet(selectedSet, selectedIndex + 1);
            }}
          />
        )}
      </BottomSheet>
    </section>
  );
}
