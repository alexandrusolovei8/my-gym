import { useCallback, useContext, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { DockSlotContext } from '@/components/dockSlot';
import { guard } from '@/components/guard';
import { PauseIcon, PlayIcon, TimerIcon } from '@/components/icons';
import { useLiveRecords } from '@/features/progress/hooks';
import { useRoutine } from '@/features/routines/hooks';
import { ExerciseCard } from '@/features/workout/ExerciseCard';
import { FinishWorkoutSheet } from '@/features/workout/FinishWorkoutSheet';
import { useActiveWorkout, useWorkoutSets } from '@/features/workout/hooks';
import { useRestTimerStore } from '@/features/workout/restTimerStore';
import { SessionDetails } from '@/features/workout/SessionDetails';
import { useNow } from '@/features/workout/useNow';
import { useWakeLock } from '@/features/workout/useWakeLock';
import { workoutActions } from '@/features/workout/workoutActions';
import { formatDuration } from '@/lib/format';
import { groupSetsByExercise } from '@/lib/groupSets';
import { strings } from '@/lib/strings';
import { activeDurationMs, isPaused } from '@/lib/workoutTime';

export function WorkoutPage() {
  const navigate = useNavigate();
  const workout = useActiveWorkout();
  const sets = useWorkoutSets(workout?.id);
  const routine = useRoutine(workout?.routineId);
  const liveRecords = useLiveRecords(workout?.id);
  const now = useNow(1000);
  const stopRest = useRestTimerStore((state) => state.stop);
  const dock = useContext(DockSlotContext);
  const [finishing, setFinishing] = useState(false);
  const closeFinish = useCallback(() => {
    setFinishing(false);
  }, []);
  useWakeLock(workout !== undefined && workout !== null && !isPaused(workout));

  if (workout === null) return <Navigate to="/" replace />;
  if (workout === undefined || sets === undefined) {
    return <p className="p-6 text-slate-400">{strings.common.loading}</p>;
  }

  const groups = groupSetsByExercise(sets, workout.exerciseOrder);
  const paused = isPaused(workout);
  const shownOrder = groups.map((group) => group.exerciseId);

  const togglePause = () => {
    if (paused) {
      void guard(workoutActions.resumeWorkout(workout.id));
    } else {
      stopRest();
      void guard(workoutActions.pauseWorkout(workout.id));
    }
  };

  const leave = async (action: Promise<void>) => {
    await action;
    stopRest();
    setFinishing(false);
    await navigate('/', { replace: true });
  };

  const actionBar = (
    <div
      role="group"
      aria-label={strings.workout.actionsLabel}
      className="border-t border-slate-800 bg-slate-950/95 backdrop-blur"
    >
      <div className="mx-auto flex max-w-md gap-3 px-3 py-2">
        <button
          type="button"
          aria-label={paused ? strings.workout.resumeWorkout : strings.workout.pause}
          aria-pressed={paused}
          className={`flex size-14 shrink-0 items-center justify-center rounded-xl focus-visible:outline-2 focus-visible:outline-emerald-400 ${paused ? 'bg-amber-300 text-slate-950' : 'bg-slate-800 text-slate-100'}`}
          onClick={togglePause}
        >
          {paused ? <PlayIcon /> : <PauseIcon />}
        </button>
        <button
          type="button"
          className="min-h-14 flex-1 rounded-xl bg-emerald-500 text-lg font-semibold text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400 active:bg-emerald-600"
          onClick={() => {
            setFinishing(true);
          }}
        >
          {strings.workout.finish}
        </button>
      </div>
    </div>
  );

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="sticky top-0 z-30 flex min-h-14 items-center justify-between gap-2 border-b border-slate-800 bg-slate-950/95 px-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 backdrop-blur">
        <h1 className="min-w-0 flex-1 truncate font-semibold text-slate-300">
          {routine?.name ?? strings.workout.title}
        </h1>
        <p
          className={`flex shrink-0 items-center gap-1.5 text-xl font-semibold tabular-nums ${paused ? 'text-amber-300' : 'text-slate-100'}`}
          aria-label={strings.workout.elapsedLabel}
        >
          <TimerIcon width={20} height={20} />
          {formatDuration(activeDurationMs(workout, now))}
        </p>
      </header>

      <main className="flex flex-1 flex-col gap-3 p-2 pb-56">
        {paused && (
          <section
            aria-labelledby="paused-title"
            className="flex items-center gap-3 rounded-2xl border border-amber-400/40 bg-amber-950/40 p-3"
          >
            <div className="min-w-0 flex-1">
              <h2 id="paused-title" className="font-semibold text-amber-200">
                {strings.workout.pausedTitle}
              </h2>
              <p className="text-sm text-amber-100/80">{strings.workout.pausedHint}</p>
            </div>
            <button
              type="button"
              className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl bg-amber-300 px-4 font-semibold text-slate-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-300"
              onClick={togglePause}
            >
              <PlayIcon width={16} height={16} /> {strings.workout.resume}
            </button>
          </section>
        )}
        {groups.length === 0 && (
          <p className="py-8 text-center text-slate-400">{strings.workout.empty}</p>
        )}
        {groups.map((group) => (
          <ExerciseCard
            key={group.exerciseId}
            workoutId={workout.id}
            exerciseId={group.exerciseId}
            sets={group.sets}
            now={now}
            target={routine?.items.find((item) => item.exerciseId === group.exerciseId)}
            liveRecords={liveRecords}
            shownOrder={shownOrder}
            replacePath={`/workout/replace/${group.exerciseId}`}
          />
        ))}
        <Link
          to="/workout/add"
          className="flex min-h-14 items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 text-lg font-semibold text-slate-300 hover:border-emerald-500 hover:text-emerald-400 focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          + {strings.workout.addExercise}
        </Link>
        <SessionDetails workout={workout} />
      </main>

      {dock && createPortal(actionBar, dock)}

      <FinishWorkoutSheet
        open={finishing}
        workout={workout}
        sets={sets}
        now={now}
        onClose={closeFinish}
        onFinish={(discardIncomplete) =>
          void guard(leave(workoutActions.finishWorkout(workout.id, { discardIncomplete })))
        }
        onDiscard={() => void guard(leave(workoutActions.discardWorkout(workout.id)))}
      />
    </div>
  );
}
