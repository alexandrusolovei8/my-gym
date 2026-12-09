import { useLiveQuery } from 'dexie-react-hooks';
import { repositories } from '@/db';
import type { Exercise, UUID, Workout, WorkoutSet } from '@/db/types';
import type { LastSession } from '@/db/repositories';

/** Workout in progress: `undefined` while loading, `null` when there is none. */
export function useActiveWorkout(): Workout | null | undefined {
  return useLiveQuery(async () => (await repositories.workouts.getInProgress()) ?? null, []);
}

export function useWorkoutSets(workoutId: UUID | undefined): WorkoutSet[] | undefined {
  return useLiveQuery(
    async () => (workoutId ? repositories.sets.listByWorkout(workoutId) : []),
    [workoutId],
  );
}

/** Last session of an exercise before the given workout: `null` when there is none. */
export function useLastSession(
  exerciseId: UUID,
  excludeWorkoutId: UUID,
): LastSession | null | undefined {
  return useLiveQuery(
    async () => (await repositories.sets.getLastSession(exerciseId, { excludeWorkoutId })) ?? null,
    [exerciseId, excludeWorkoutId],
  );
}

export function useExercise(exerciseId: UUID): Exercise | undefined {
  return useLiveQuery(() => repositories.exercises.getById(exerciseId), [exerciseId]);
}

/** Ids of exercises logged in seconds (no volume, no 1RM). */
export function useTimedExerciseIds(): ReadonlySet<string> {
  return useLiveQuery(() => repositories.exercises.timedIds(), []) ?? EMPTY_IDS;
}

const EMPTY_IDS: ReadonlySet<string> = new Set();
