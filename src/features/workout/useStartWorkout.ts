import { useNavigate } from 'react-router-dom';
import { guard } from '@/components/guard';
import { ensurePersistentStorage } from '@/db/persistence';
import { workoutActions } from './workoutActions';

/** Starts an empty workout (or resumes the one in progress) and opens it. */
export function useStartWorkout(): () => void {
  const navigate = useNavigate();
  return () => {
    void ensurePersistentStorage();
    void guard(workoutActions.startWorkout().then(() => navigate('/workout')));
  };
}
