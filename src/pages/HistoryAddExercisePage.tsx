import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ExercisePicker } from '@/features/exercises/ExercisePicker';
import { useWorkoutSets } from '@/features/workout/hooks';
import { workoutActions } from '@/features/workout/workoutActions';

/** Adds an exercise to a past workout. */
export function HistoryAddExercisePage() {
  const { workoutId = '' } = useParams();
  const navigate = useNavigate();
  const sets = useWorkoutSets(workoutId);
  const added = useMemo(() => new Set(sets?.map((set) => set.exerciseId)), [sets]);
  const backTo = `/history/${workoutId}`;

  return (
    <ExercisePicker
      backTo={backTo}
      addedIds={added}
      onPick={async (exerciseId) => {
        await workoutActions.addExercise(workoutId, exerciseId);
        await navigate(backTo);
      }}
    />
  );
}
