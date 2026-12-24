import { useLiveQuery } from 'dexie-react-hooks';
import { repositories } from '@/db';
import type { Exercise, UUID, Workout } from '@/db/types';
import { bodyweightEntries, type BodyweightEntry } from '@/lib/bodyweight';
import type { MuscleSet } from '@/lib/muscleVolume';
import {
  currentRecords,
  findRecordEvents,
  liveRecords,
  type ExerciseRecords,
  type PerformedSet,
  type RecordEvent,
  type RecordKind,
} from '@/lib/personalRecords';
import {
  exerciseProgress,
  progressProfile,
  type ProgressPoint,
  type ProgressProfile,
} from '@/lib/progressSeries';
import { compareEs } from '@/lib/text';

/** Every set of every finished workout, with the workout's start time. */
async function loadPerformedSets(exerciseId?: UUID): Promise<{
  sets: PerformedSet[];
  workoutTimes: number[];
}> {
  const workouts = await repositories.workouts.listFinished();
  const startedAt = new Map(workouts.map((w) => [w.id, w.startedAt]));
  const timed = await repositories.exercises.timedIds();
  const raw = exerciseId
    ? (await repositories.sets.listByExercise(exerciseId)).filter((s) => startedAt.has(s.workoutId))
    : await repositories.sets.listByWorkouts([...startedAt.keys()]);
  const sets = raw.map((set) => ({
    ...set,
    performedAt: startedAt.get(set.workoutId) ?? 0,
    timed: timed.has(set.exerciseId),
  }));
  return { sets, workoutTimes: workouts.map((w) => w.startedAt) };
}

export interface ExerciseSummary {
  exercise: Exercise;
  sessions: number;
  lastPerformedAt: number;
  profile: ProgressProfile;
  /** All-time best in the measure of the profile: kg of 1RM, reps or seconds. */
  best: number;
}

export interface ProgressOverview {
  workoutTimes: number[];
  /** Most recent first. */
  recentRecords: (RecordEvent & { exerciseName: string; timed: boolean })[];
  /** Exercises you have done, most recently done first. */
  exercises: ExerciseSummary[];
  muscleSets: MuscleSet[];
  /** Oldest first. */
  bodyweight: BodyweightEntry[];
  /** Newest workout, finished or not: where today's bodyweight is written. */
  latestWorkout: Workout | undefined;
}

const PROFILE_BEST = {
  weighted: 'bestOneRepMaxKg',
  bodyweight: 'maxReps',
  timed: 'bestDurationSec',
} as const satisfies Record<ProgressProfile, keyof ProgressPoint>;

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
      const profile = progressProfile(exercise.measure === 'time', points);
      summaries.push({
        exercise,
        sessions: points.length,
        lastPerformedAt: last.performedAt,
        profile,
        best: Math.max(...points.map((p) => p[PROFILE_BEST[profile]])),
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
      .map((event) => {
        const exercise = byId.get(event.exerciseId);
        return {
          ...event,
          exerciseName: exercise?.name ?? '',
          timed: exercise?.measure === 'time',
        };
      });

    const muscleSets = sets.flatMap((set) => {
      const muscleGroup = byId.get(set.exerciseId)?.muscleGroup;
      if (!muscleGroup) return [];
      const { type, completed, performedAt } = set;
      return [{ muscleGroup, type, completed, performedAt }];
    });

    const workouts = await repositories.workouts.listRecent();

    return {
      workoutTimes,
      recentRecords,
      exercises: summaries,
      muscleSets,
      bodyweight: bodyweightEntries(workouts),
      latestWorkout: workouts[0],
    };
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

/** setId -> record kinds being set in the given workout (for the trophy badge). */
export function useLiveRecords(workoutId: UUID | undefined): Map<string, RecordKind[]> {
  const records = useLiveQuery(async () => {
    if (!workoutId) return new Map<string, RecordKind[]>();
    const timed = await repositories.exercises.timedIds();
    const current = await repositories.sets.listByWorkout(workoutId);
    const exerciseIds = [...new Set(current.map((s) => s.exerciseId))];
    const finished = new Set((await repositories.workouts.listFinished()).map((w) => w.id));
    const previous = (
      await Promise.all(exerciseIds.map((id) => repositories.sets.listByExercise(id)))
    )
      .flat()
      .filter((s) => s.workoutId !== workoutId && finished.has(s.workoutId));
    const flag = <T extends { exerciseId: string }>(set: T) => ({
      ...set,
      timed: timed.has(set.exerciseId),
    });
    return liveRecords(previous.map(flag), current.map(flag));
  }, [workoutId]);
  return records ?? new Map<string, RecordKind[]>();
}
