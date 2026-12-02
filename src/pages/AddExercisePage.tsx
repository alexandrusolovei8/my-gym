import { useMemo } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ExercisePicker } from '@/features/exercises/ExercisePicker';
import { useActiveWorkout, useWorkoutSets } from '@/features/workout/hooks';
import { workoutActions } from '@/features/workout/workoutActions';

/** Adds an exercise to the workout in progress. */
export function AddExercisePage() {
  const navigate = useNavigate();
  const workout = useActiveWorkout();
  const sets = useWorkoutSets(workout?.id);
  const added = useMemo(() => new Set(sets?.map((set) => set.exerciseId)), [sets]);

  if (workout === null) return <Navigate to="/" replace />;

  return (
    <ExercisePicker
      backTo="/workout"
      addedIds={added}
      onPick={async (exerciseId) => {
        if (!workout) return;
        await workoutActions.addExercise(workout.id, exerciseId);
        await navigate('/workout');
      }}
    />
  );
}
