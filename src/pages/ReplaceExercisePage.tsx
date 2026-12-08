import { useMemo } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { ExercisePicker } from '@/features/exercises/ExercisePicker';
import { useRoutine } from '@/features/routines/hooks';
import { routineActions } from '@/features/routines/routineActions';
import { useActiveWorkout, useExercise, useWorkoutSets } from '@/features/workout/hooks';
import { workoutActions } from '@/features/workout/workoutActions';
import { strings } from '@/lib/strings';

function useReplaceTitle(exerciseId: string): string {
  const exercise = useExercise(exerciseId);
  return strings.exercisePicker.replaceTitle(exercise?.name ?? '');
}

/** Swaps an exercise of the workout in progress, keeping its sets. */
export function ReplaceWorkoutExercisePage() {
  const { exerciseId = '' } = useParams();
  const navigate = useNavigate();
  const workout = useActiveWorkout();
  const sets = useWorkoutSets(workout?.id);
  const added = useMemo(() => new Set(sets?.map((set) => set.exerciseId)), [sets]);
  const title = useReplaceTitle(exerciseId);

  if (workout === null) return <Navigate to="/" replace />;

  return (
    <ExercisePicker
      backTo="/workout"
      addedIds={added}
      title={title}
      onPick={async (toId) => {
        if (!workout) return;
        await workoutActions.replaceExercise(workout.id, exerciseId, toId);
        await navigate('/workout');
      }}
    />
  );
}

/** Swaps an exercise of a past workout, keeping its sets. */
export function ReplaceHistoryExercisePage() {
  const { workoutId = '', exerciseId = '' } = useParams();
  const navigate = useNavigate();
  const sets = useWorkoutSets(workoutId);
  const added = useMemo(() => new Set(sets?.map((set) => set.exerciseId)), [sets]);
  const title = useReplaceTitle(exerciseId);
  const backTo = `/history/${workoutId}`;

  return (
    <ExercisePicker
      backTo={backTo}
      addedIds={added}
      title={title}
      onPick={async (toId) => {
        await workoutActions.replaceExercise(workoutId, exerciseId, toId);
        await navigate(backTo);
      }}
    />
  );
}

/** Swaps an exercise of a routine, keeping its place and targets. */
export function ReplaceRoutineExercisePage() {
  const { routineId = '', exerciseId = '' } = useParams();
  const navigate = useNavigate();
  const routine = useRoutine(routineId);
  const added = useMemo(() => new Set(routine?.items.map((item) => item.exerciseId)), [routine]);
  const title = useReplaceTitle(exerciseId);
  const backTo = `/routines/${routineId}`;

  return (
    <ExercisePicker
      backTo={backTo}
      addedIds={added}
      title={title}
      onPick={async (toId) => {
        await routineActions.replaceExercise(routineId, exerciseId, toId);
        await navigate(backTo);
      }}
    />
  );
}
