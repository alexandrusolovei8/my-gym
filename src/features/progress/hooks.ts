import { useLiveQuery } from 'dexie-react-hooks';
import { repositories } from '@/db';
import type { Exercise, UUID } from '@/db/types';
import {
  currentRecords,
  findRecordEvents,
  liveRecords,
  type ExerciseRecords,
  type PerformedSet,
  type RecordEvent,
  type RecordKind,
} from '@/lib/personalRecords';
import { exerciseProgress, type ProgressPoint } from '@/lib/progressSeries';
import { compareEs } from '@/lib/text';

/** Every set of every finished workout, with the workout's start time. */
async function loadPerformedSets(exerciseId?: UUID): Promise<{
  sets: PerformedSet[];
  workoutTimes: number[];
}> {
  const workouts = await repositories.workouts.listFinished();
  const startedAt = new Map(workouts.map((w) => [w.id, w.startedAt]));
  // Holds logged in seconds have no weight records or 1RM.
  const timed = await repositories.exercises.timedIds();
  const raw = (
    exerciseId
      ? (await repositories.sets.listByExercise(exerciseId)).filter((s) =>
          startedAt.has(s.workoutId),
        )
      : await repositories.sets.listByWorkouts([...startedAt.keys()])
  ).filter((s) => !timed.has(s.exerciseId));
  const sets = raw.map((set) => ({ ...set, performedAt: startedAt.get(set.workoutId) ?? 0 }));
  return { sets, workoutTimes: workouts.map((w) => w.startedAt) };
}

export interface ExerciseSummary {
  exercise: Exercise;
  sessions: number;
  lastPerformedAt: number;
  bestOneRepMaxKg: number;
}

export interface ProgressOverview {
  workoutTimes: number[];
  /** Most recent first. */
  recentRecords: (RecordEvent & { exerciseName: string })[];
  /** Exercises you have done, most recently done first. */
  exercises: ExerciseSummary[];
}

export function useProgressOverview(): ProgressOverview | undefined {
  return useLiveQuery(async () => {
    const { sets, workoutTimes } = await loadPerformedSets();
    const exerciseIds = [...new Set(sets.map((s) => s.exerciseId))];
    const exercises = await repositories.exercises.getMany(exerciseIds);
    const byId = new Map(exercises.map((e) => [e.id, e]));

    const summaries: ExerciseSummary[] = [];
    for (const exercise of exercises) {
      const points = exerciseProgress(sets.filter((s) => s.exerciseId === exercise.id));
      const last = points.at(-1);
      if (!last) continue;
      summaries.push({
        exercise,
        sessions: points.length,
        lastPerformedAt: last.performedAt,
        bestOneRepMaxKg: Math.max(...points.map((p) => p.bestOneRepMaxKg)),
      });
    }
    summaries.sort(
      (a, b) =>
        b.lastPerformedAt - a.lastPerformedAt || compareEs(a.exercise.name, b.exercise.name),
    );

    const recentRecords = findRecordEvents(sets)
      .filter((event) => byId.has(event.exerciseId))
      .reverse()
      .slice(0, 8)
      .map((event) => ({ ...event, exerciseName: byId.get(event.exerciseId)?.name ?? '' }));

    return { workoutTimes, recentRecords, exercises: summaries };
  }, []);
}

export interface ExerciseProgress {
  exercise: Exercise;
  points: ProgressPoint[];
  records: ExerciseRecords;
  /** Most recent first. */
  events: RecordEvent[];
}

/** `undefined` while loading, `null` if the exercise does not exist. */
export function useExerciseProgress(exerciseId: UUID): ExerciseProgress | null | undefined {
  return useLiveQuery(async () => {
    const exercise = await repositories.exercises.getById(exerciseId);
    if (!exercise) return null;
    const { sets } = await loadPerformedSets(exerciseId);
    return {
      exercise,
      points: exerciseProgress(sets),
      records: currentRecords(sets),
      events: findRecordEvents(sets).reverse(),
    };
  }, [exerciseId]);
}

/** setId -> record kinds being set in the given workout (for the 🏆 badge). */
export function useLiveRecords(workoutId: UUID | undefined): Map<string, RecordKind[]> {
  const records = useLiveQuery(async () => {
    if (!workoutId) return new Map<string, RecordKind[]>();
    const timed = await repositories.exercises.timedIds();
    const current = (await repositories.sets.listByWorkout(workoutId)).filter(
      (s) => !timed.has(s.exerciseId),
    );
    const exerciseIds = [...new Set(current.map((s) => s.exerciseId))];
    const finished = new Set((await repositories.workouts.listFinished()).map((w) => w.id));
    const previous = (
      await Promise.all(exerciseIds.map((id) => repositories.sets.listByExercise(id)))
    )
      .flat()
      .filter((s) => s.workoutId !== workoutId && finished.has(s.workoutId));
    return liveRecords(previous, current);
  }, [workoutId]);
  return records ?? new Map<string, RecordKind[]>();
}
