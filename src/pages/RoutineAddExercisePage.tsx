import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ExercisePicker } from '@/features/exercises/ExercisePicker';
import { useRoutine } from '@/features/routines/hooks';
import { routineActions } from '@/features/routines/routineActions';

/** Adds an exercise to a routine. */
export function RoutineAddExercisePage() {
  const { routineId = '' } = useParams();
  const navigate = useNavigate();
  const routine = useRoutine(routineId);
  const added = useMemo(() => new Set(routine?.items.map((item) => item.exerciseId)), [routine]);
  const backTo = `/routines/${routineId}`;

  return (
    <ExercisePicker
      backTo={backTo}
      addedIds={added}
      onPick={async (exerciseId) => {
        await routineActions.addExercise(routineId, exerciseId);
        await navigate(backTo);
      }}
    />
  );
}
