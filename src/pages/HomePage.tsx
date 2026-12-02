import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { useActiveWorkout } from '@/features/workout/hooks';
import { useNow } from '@/features/workout/useNow';
import { workoutActions } from '@/features/workout/workoutActions';
import { formatDuration } from '@/lib/format';
import { strings } from '@/lib/strings';

export function HomePage() {
  const navigate = useNavigate();
  const active = useActiveWorkout();
  const now = useNow(1000, Boolean(active));

  const start = async () => {
    await workoutActions.startWorkout();
    await navigate('/workout');
  };

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-between gap-8 p-6">
      <header className="pt-12 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-slate-100">{strings.appName}</h1>
        <p className="mt-2 text-lg text-slate-400">{strings.tagline}</p>
      </header>

      <div className="pb-[env(safe-area-inset-bottom)]">
        {active === undefined ? null : active ? (
          <Button block onClick={() => void navigate('/workout')}>
            <span className="flex flex-col leading-tight">
              <span>{strings.home.continueWorkout}</span>
              <span className="text-sm font-medium opacity-80">
                {strings.home.elapsed(formatDuration(now - active.startedAt))}
              </span>
            </span>
          </Button>
        ) : (
          <Button block onClick={() => void start()}>
            ▶ {strings.home.startWorkout}
          </Button>
        )}
      </div>
    </main>
  );
}
