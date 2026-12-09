import { groupSetsByExercise } from './groupSets';
import { activeDurationMs, type WorkoutTiming } from './workoutTime';
import { summarizeWorkout, type SummarySet, type WorkoutSummary } from './workoutSummary';

interface HistoryWorkout extends WorkoutTiming {
  id: string;
  exerciseOrder?: readonly string[] | undefined;
}

interface HistorySet extends SummarySet {
  workoutId: string;
  order: number;
  createdAt: number;
}

export interface HistoryEntry<W extends HistoryWorkout> {
  workout: W;
  summary: WorkoutSummary;
  /** Exercise names in the order they were done. */
  exerciseNames: string[];
}

/**
 * Builds the history list: one entry per workout (input order kept) with its
 * summary and exercise names. Sets of unknown workouts are ignored.
 */
export function buildHistoryEntries<W extends HistoryWorkout>(
  workouts: readonly W[],
  sets: readonly HistorySet[],
  exerciseNames: ReadonlyMap<string, string>,
  timedExerciseIds: ReadonlySet<string> = new Set(),
): HistoryEntry<W>[] {
  const setsByWorkout = new Map<string, HistorySet[]>();
  for (const set of sets) {
    const list = setsByWorkout.get(set.workoutId);
    if (list) list.push(set);
    else setsByWorkout.set(set.workoutId, [set]);
  }

  return workouts.map((workout) => {
    const workoutSets = setsByWorkout.get(workout.id) ?? [];
    const names = groupSetsByExercise(workoutSets, workout.exerciseOrder).map(
      ({ exerciseId }) => exerciseNames.get(exerciseId) ?? '?',
    );

    return {
      workout,
      summary: summarizeWorkout(
        activeDurationMs(workout, workout.endedAt ?? workout.startedAt),
        workoutSets,
        timedExerciseIds,
      ),
      exerciseNames: names,
    };
  });
}

/** "Press de banca, Remo con barra y 2 más". */
export function formatExerciseList(names: readonly string[], max = 2): string {
  if (names.length <= max) return names.join(', ');
  return `${names.slice(0, max).join(', ')} y ${String(names.length - max)} más`;
}
