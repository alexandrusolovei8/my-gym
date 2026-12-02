import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import type { Workout, WorkoutSet } from '@/db/types';
import { formatDuration, formatWeight } from '@/lib/format';
import { strings } from '@/lib/strings';
import { summarizeWorkout } from '@/lib/workoutSummary';

interface FinishWorkoutSheetProps {
  open: boolean;
  workout: Workout;
  sets: WorkoutSet[];
  now: number;
  onClose: () => void;
  onFinish: (discardIncomplete: boolean) => void;
  onDiscard: () => void;
}

export function FinishWorkoutSheet({
  open,
  workout,
  sets,
  now,
  onClose,
  onFinish,
  onDiscard,
}: FinishWorkoutSheetProps) {
  const summary = summarizeWorkout(workout.startedAt, now, sets);

  const stats = [
    { label: strings.finish.duration, value: formatDuration(summary.durationMs) },
    { label: strings.finish.exercises, value: String(summary.exerciseCount) },
    { label: strings.finish.sets, value: String(summary.completedSets) },
    {
      label: strings.finish.volume,
      value: strings.finish.volumeValue(formatWeight(summary.volumeKg)),
    },
  ];

  return (
    <BottomSheet open={open} title={strings.finish.title} onClose={onClose}>
      <dl className="mb-4 grid grid-cols-2 gap-2">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-xl bg-slate-800 p-3">
            <dt className="text-xs text-slate-400 uppercase">{stat.label}</dt>
            <dd className="text-xl font-bold text-slate-100 tabular-nums">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <div className="flex flex-col gap-2">
        {summary.completedSets === 0 ? (
          <>
            <p className="text-slate-300">{strings.finish.nothingCompleted}</p>
            <Button variant="danger" block onClick={onDiscard}>
              {strings.finish.discard}
            </Button>
          </>
        ) : summary.incompleteSets > 0 ? (
          <>
            <p className="text-slate-300">
              {strings.finish.incompleteWarning(summary.incompleteSets)}
            </p>
            <Button
              block
              onClick={() => {
                onFinish(true);
              }}
            >
              {strings.finish.finishDiscardingIncomplete}
            </Button>
            <Button
              variant="secondary"
              block
              onClick={() => {
                onFinish(false);
              }}
            >
              {strings.finish.finishKeepingAll}
            </Button>
          </>
        ) : (
          <Button
            block
            onClick={() => {
              onFinish(false);
            }}
          >
            {strings.finish.finishConfirm}
          </Button>
        )}
        <Button variant="ghost" block onClick={onClose}>
          {strings.finish.keepTraining}
        </Button>
      </div>
    </BottomSheet>
  );
}
