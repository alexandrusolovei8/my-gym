import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { GearIcon } from '@/components/icons';
import { ensurePersistentStorage } from '@/db/persistence';
import { useRoutines } from '@/features/routines/hooks';
import { useDemoData } from '@/features/settings/useDemoData';
import { useStartRoutine } from '@/features/routines/useStartRoutine';
import { useActiveWorkout } from '@/features/workout/hooks';
import { useNow } from '@/features/workout/useNow';
import { workoutActions } from '@/features/workout/workoutActions';
import { formatDuration } from '@/lib/format';
import { strings } from '@/lib/strings';
import { activeDurationMs, isPaused } from '@/lib/workoutTime';

export function HomePage() {
  const navigate = useNavigate();
  const active = useActiveWorkout();
  const routines = useRoutines();
  const startRoutine = useStartRoutine();
  const now = useNow(1000, Boolean(active));
  const demo = useDemoData();

  const tryDemo = async () => {
    await demo.load();
    await navigate('/progress');
  };

  const start = async () => {
    void ensurePersistentStorage();
    await workoutActions.startWorkout();
    await navigate('/workout');
  };

  const startable = routines?.filter((routine) => routine.items.length > 0) ?? [];

  return (
    <main className="relative mx-auto flex min-h-dvh max-w-md flex-col justify-between gap-8 p-6 pt-[calc(1.5rem+env(safe-area-inset-top))] pb-40">
      <Link
        to="/settings"
        aria-label={strings.settings.open}
        className="absolute top-[calc(0.75rem+env(safe-area-inset-top))] right-3 flex size-11 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-emerald-400"
      >
        <GearIcon />
      </Link>
      <header className="pt-12 text-center">
        <h1 className="text-4xl font-bold tracking-tight text-slate-100">{strings.appName}</h1>
        <p className="mt-2 text-lg text-slate-400">{strings.tagline}</p>
      </header>

      {active === undefined ? null : active ? (
        <Button block onClick={() => void navigate('/workout')}>
          <span className="flex flex-col leading-tight">
            <span>{strings.home.continueWorkout}</span>
            <span className="text-sm font-medium opacity-80">
              {(isPaused(active) ? strings.home.pausedElapsed : strings.home.elapsed)(
                formatDuration(activeDurationMs(active, now)),
              )}
            </span>
          </span>
        </Button>
      ) : (
        <div className="flex flex-col gap-4">
          {startable.length > 0 && (
            <section aria-labelledby="from-routine">
              <h2
                id="from-routine"
                className="mb-2 text-sm font-semibold tracking-wide text-slate-400 uppercase"
              >
                {strings.home.fromRoutine}
              </h2>
              <ul className="flex flex-col gap-2">
                {startable.map((routine) => (
                  <li key={routine.id}>
                    <Button
                      variant="secondary"
                      block
                      aria-label={strings.home.startRoutine(routine.name)}
                      onClick={() => void startRoutine(routine.id)}
                    >
                      ▶ {routine.name}
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Button block onClick={() => void start()}>
            ▶ {startable.length > 0 ? strings.home.startEmpty : strings.home.startWorkout}
          </Button>
          {demo.empty && (
            <div className="flex flex-col gap-1 text-center">
              <Button variant="ghost" block onClick={() => void tryDemo()}>
                {strings.home.tryDemo}
              </Button>
              <p className="text-sm text-slate-400">{strings.home.tryDemoHint}</p>
            </div>
          )}
        </div>
      )}
    </main>
  );
}
