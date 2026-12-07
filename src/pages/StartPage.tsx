import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ensurePersistentStorage } from '@/db/persistence';
import { workoutActions } from '@/features/workout/workoutActions';
import { strings } from '@/lib/strings';

/** Target of the "Empezar entrenamiento" app shortcut: starts (or resumes) a workout. */
export function StartPage() {
  const navigate = useNavigate();

  useEffect(() => {
    let cancelled = false;
    void ensurePersistentStorage();
    void workoutActions.startWorkout().then(() => {
      if (!cancelled) void navigate('/workout', { replace: true });
    });
    return () => {
      cancelled = true;
    };
  }, [navigate]);

  return (
    <p className="p-6 pt-[calc(1.5rem+env(safe-area-inset-top))] text-slate-400">
      {strings.common.loading}
    </p>
  );
}
