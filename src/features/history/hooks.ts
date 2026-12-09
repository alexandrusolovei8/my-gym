import { useLiveQuery } from 'dexie-react-hooks';
import { repositories } from '@/db';
import type { UUID, Workout } from '@/db/types';
import { buildHistoryEntries, type HistoryEntry } from '@/lib/history';

/** Finished workouts with their summaries, most recent first. */
export function useWorkoutHistory(): HistoryEntry<Workout>[] | undefined {
  return useLiveQuery(async () => {
    const workouts = await repositories.workouts.listFinished();
    const sets = await repositories.sets.listByWorkouts(workouts.map((workout) => workout.id));
    const exerciseIds = [...new Set(sets.map((set) => set.exerciseId))];
    const exercises = await repositories.exercises.getMany(exerciseIds);
    const names = new Map(exercises.map((exercise) => [exercise.id, exercise.name]));
    const timed = new Set(exercises.filter((e) => e.measure === 'time').map((e) => e.id));
    return buildHistoryEntries(workouts, sets, names, timed);
  }, []);
}

/** A workout by id: `undefined` while loading, `null` if missing or deleted. */
export function useWorkout(workoutId: UUID | undefined): Workout | null | undefined {
  return useLiveQuery(
    async () => (workoutId ? ((await repositories.workouts.getById(workoutId)) ?? null) : null),
    [workoutId],
  );
}
