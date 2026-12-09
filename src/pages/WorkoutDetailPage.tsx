import { useCallback, useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { TrashIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { useToastStore } from '@/components/toastStore';
import { useWorkout } from '@/features/history/hooks';
import { routineActions } from '@/features/routines/routineActions';
import { ExerciseCard } from '@/features/workout/ExerciseCard';
import { useTimedExerciseIds, useWorkoutSets } from '@/features/workout/hooks';
import { workoutActions } from '@/features/workout/workoutActions';
import { WorkoutStats } from '@/features/workout/WorkoutStats';
import { formatShortDate, formatWorkoutDate } from '@/lib/dates';
import { groupSetsByExercise } from '@/lib/groupSets';
import { strings } from '@/lib/strings';
import { activeDurationMs } from '@/lib/workoutTime';
import { summarizeWorkout } from '@/lib/workoutSummary';

export function WorkoutDetailPage() {
  const { workoutId } = useParams();
  const navigate = useNavigate();
  const workout = useWorkout(workoutId);
  const sets = useWorkoutSets(workoutId);
  const timed = useTimedExerciseIds();
  const showToast = useToastStore((state) => state.show);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const closeConfirm = useCallback(() => {
    setConfirmingDelete(false);
  }, []);

  if (workout === null) return <Navigate to="/history" replace />;
  if (workout && workout.endedAt === undefined) return <Navigate to="/workout" replace />;
  if (workout === undefined || sets === undefined) {
    return <p className="p-6 text-slate-400">{strings.common.loading}</p>;
  }

  const groups = groupSetsByExercise(sets, workout.exerciseOrder);
  const shownOrder = groups.map((group) => group.exerciseId);
  const summary = summarizeWorkout(
    activeDurationMs(workout, workout.endedAt ?? workout.startedAt),
    sets,
    timed,
  );

  const deleteWorkout = async () => {
    setConfirmingDelete(false);
    const deleted = await workoutActions.deleteWorkout(workout.id);
    await navigate('/history', { replace: true });
    showToast({
      message: strings.history.deleted,
      actionLabel: strings.toast.undo,
      onAction: () => void workoutActions.restoreWorkout(deleted),
    });
  };

  const saveAsRoutine = async () => {
    const routine = await routineActions.createFromWorkout(
      workout.id,
      strings.history.routineName(formatShortDate(workout.startedAt)),
    );
    showToast({ message: strings.history.routineCreated });
    await navigate(`/routines/${routine.id}`);
  };

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-28">
      <PageHeader
        title={formatWorkoutDate(workout.startedAt)}
        backTo="/history"
        actions={
          <button
            type="button"
            aria-label={strings.history.delete}
            className="flex size-11 items-center justify-center rounded-lg text-rose-400 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
            onClick={() => {
              setConfirmingDelete(true);
            }}
          >
            <TrashIcon />
          </button>
        }
      />

      <main className="flex flex-col gap-3 p-2">
        <WorkoutStats summary={summary} />

        <label className="flex flex-col gap-1 text-sm font-medium text-slate-400">
          {strings.history.notes}
          <textarea
            key={workout.id}
            defaultValue={workout.notes ?? ''}
            placeholder={strings.history.notesPlaceholder}
            rows={2}
            className="rounded-xl bg-slate-900 p-3 text-base text-slate-100 placeholder:text-slate-600 focus:outline-2 focus:outline-emerald-400"
            onBlur={(event) => void workoutActions.updateNotes(workout.id, event.target.value)}
          />
        </label>

        {groups.map((group) => (
          <ExerciseCard
            key={group.exerciseId}
            workoutId={workout.id}
            exerciseId={group.exerciseId}
            sets={group.sets}
            now={workout.startedAt}
            mode="edit"
            shownOrder={shownOrder}
            replacePath={`/history/${workout.id}/replace/${group.exerciseId}`}
          />
        ))}

        <Link
          to={`/history/${workout.id}/add`}
          className="flex min-h-14 items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 text-lg font-semibold text-slate-300 hover:border-emerald-500 hover:text-emerald-400 focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          + {strings.workout.addExercise}
        </Link>

        {groups.length > 0 && (
          <Button variant="secondary" block onClick={() => void saveAsRoutine()}>
            {strings.history.saveAsRoutine}
          </Button>
        )}
      </main>

      <BottomSheet
        open={confirmingDelete}
        title={strings.history.deleteConfirm}
        onClose={closeConfirm}
      >
        <div className="flex flex-col gap-2">
          <Button variant="danger" block onClick={() => void deleteWorkout()}>
            {strings.history.delete}
          </Button>
          <Button variant="ghost" block onClick={closeConfirm}>
            {strings.common.cancel}
          </Button>
        </div>
      </BottomSheet>
    </div>
  );
}
