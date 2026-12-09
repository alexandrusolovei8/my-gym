import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import type { Workout, WorkoutSet } from '@/db/types';
import { strings } from '@/lib/strings';
import { activeDurationMs } from '@/lib/workoutTime';
import { summarizeWorkout } from '@/lib/workoutSummary';
import { useTimedExerciseIds } from './hooks';
import { WorkoutStats } from './WorkoutStats';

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
  const timed = useTimedExerciseIds();
  const summary = summarizeWorkout(activeDurationMs(workout, now), sets, timed);

  return (
    <BottomSheet open={open} title={strings.finish.title} onClose={onClose}>
      <WorkoutStats summary={summary} />

      <div className="mt-4 flex flex-col gap-2">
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
