import { useNavigate } from 'react-router-dom';
import { useToastStore } from '@/components/toastStore';
import { ensurePersistentStorage } from '@/db/persistence';
import type { UUID } from '@/db/types';
import { workoutActions } from '@/features/workout/workoutActions';
import { strings } from '@/lib/strings';

/** Starts a workout from a routine and opens it (or the one already in progress). */
export function useStartRoutine(): (routineId: UUID) => Promise<void> {
  const navigate = useNavigate();
  const showToast = useToastStore((state) => state.show);

  return async (routineId) => {
    void ensurePersistentStorage();
    const workout = await workoutActions.startFromRoutine(routineId);
    if (workout.routineId !== routineId) {
      showToast({ message: strings.home.alreadyInProgress });
    }
    await navigate('/workout');
  };
}
