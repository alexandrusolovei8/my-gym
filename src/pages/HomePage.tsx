import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { guard } from '@/components/guard';
import { FlameIcon, GearIcon, PlayIcon, TimerIcon } from '@/components/icons';
import { useWorkoutHistory } from '@/features/history/hooks';
import { LastWorkoutCard } from '@/features/history/LastWorkoutCard';
import { useRoutines } from '@/features/routines/hooks';
import { useStartRoutine } from '@/features/routines/useStartRoutine';
import { useDemoData } from '@/features/settings/useDemoData';
import { useActiveWorkout } from '@/features/workout/hooks';
import { useNow } from '@/features/workout/useNow';
import { useStartWorkout } from '@/features/workout/useStartWorkout';
import { weeklyStreak } from '@/lib/calendar';
import { nextRoutine, workoutsThisWeek } from '@/lib/dashboard';
import { formatDuration } from '@/lib/format';
import { strings } from '@/lib/strings';
import { activeDurationMs, isPaused } from '@/lib/workoutTime';

function Stat({
  icon,
  label,
  value,
  unit,
}: {
  icon: ReactNode;
  label: string;
  value: number;
  unit: string;
}) {
  return (
    <div className="rounded-2xl bg-slate-900 p-4">
      <p className="flex items-center gap-1.5 text-sm font-medium text-slate-400">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-slate-300">
        <span className="text-3xl font-bold text-slate-100 tabular-nums">{value}</span> {unit}
      </p>
    </div>
  );
}

export function HomePage() {
  const navigate = useNavigate();
  const active = useActiveWorkout();
  const routines = useRoutines();
  const history = useWorkoutHistory();
  const start = useStartWorkout();
  const startRoutine = useStartRoutine();
  const now = useNow(1000, Boolean(active));
  const demo = useDemoData();

  const tryDemo = async () => {
    await demo.load();
    await navigate('/progress');
  };

  const startable = routines?.filter((routine) => routine.items.length > 0) ?? [];
  const times = history?.map((entry) => entry.workout.startedAt) ?? [];
  const last = history?.[0];
  const suggested = history
    ? nextRoutine(
        startable,
        history.map((entry) => entry.workout),
      )
    : undefined;
  const others = startable.filter((routine) => routine.id !== suggested?.id);

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 p-4 pt-[calc(1rem+env(safe-area-inset-top))] pb-40">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-100">{strings.appName}</h1>
          <p className="text-slate-400">{strings.tagline}</p>
        </div>
        <Link
          to="/settings"
          aria-label={strings.settings.open}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          <GearIcon />
        </Link>
      </header>

      {active && (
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
      )}

      {times.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          <Stat
            icon={<FlameIcon width={18} height={18} className="text-orange-400" />}
            label={strings.home.streakLabel}
            value={weeklyStreak(times, now)}
            unit={strings.home.weeks(weeklyStreak(times, now))}
          />
          <Stat
            icon={<TimerIcon width={18} height={18} className="text-sky-300" />}
            label={strings.home.thisWeekLabel}
            value={workoutsThisWeek(times, now)}
            unit={strings.home.workouts(workoutsThisWeek(times, now))}
          />
        </div>
      )}

      {last && <LastWorkoutCard entry={last} />}

      {history?.length === 0 && !active && (
        <section className="rounded-2xl bg-slate-900 p-5 text-center">
          <h2 className="text-lg font-semibold text-slate-100">{strings.home.welcomeTitle}</h2>
          <p className="mt-1 text-slate-400">{strings.home.welcomeHint}</p>
        </section>
      )}

      {active === null && history && (
        // Bottom of the screen, where the thumb is.
        <div className="mt-auto flex flex-col gap-3">
          {suggested && (
            <section
              aria-labelledby="next-routine"
              className="rounded-2xl border border-emerald-500/40 bg-slate-900 p-4"
            >
              <h2 id="next-routine" className="text-sm font-medium text-emerald-400">
                {strings.home.nextRoutine}
              </h2>
              <p className="text-xl font-bold text-slate-100">{suggested.name}</p>
              <p className="mb-3 text-sm text-slate-400">
                {strings.routines.exerciseCount(suggested.items.length)}
              </p>
              <Button
                block
                aria-label={strings.home.startRoutine(suggested.name)}
                onClick={() => void guard(startRoutine(suggested.id))}
              >
                <PlayIcon width={18} height={18} /> {strings.routines.start}
              </Button>
            </section>
          )}
          {others.length > 0 && (
            <section aria-labelledby="other-routines">
              <h2
                id="other-routines"
                className="mb-2 text-sm font-semibold tracking-wide text-slate-400 uppercase"
              >
                {strings.home.otherRoutines}
              </h2>
              <ul className="flex flex-col gap-2">
                {others.map((routine) => (
                  <li key={routine.id}>
                    <Button
                      variant="secondary"
                      block
                      aria-label={strings.home.startRoutine(routine.name)}
                      onClick={() => void guard(startRoutine(routine.id))}
                    >
                      <PlayIcon width={16} height={16} /> {routine.name}
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <Button variant={suggested ? 'secondary' : 'primary'} block onClick={start}>
            <PlayIcon width={18} height={18} />
            {startable.length > 0 ? strings.home.startEmpty : strings.home.startWorkout}
          </Button>
          {demo.empty && (
            <div className="flex flex-col gap-1 text-center">
              <Button variant="ghost" block onClick={() => void guard(tryDemo())}>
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
