import type { SetType } from '@/db/types';
import { roundTo2 } from './math';
import { estimateOneRepMax } from './oneRepMax';

/**
 * `reps` is the rep record at bodyweight (sets with no added weight) and
 * `duration` the longest hold of an exercise logged in seconds.
 */
export const RECORD_KINDS = ['weight', 'oneRepMax', 'setVolume', 'reps', 'duration'] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];

/** A set with the start time of the workout it belongs to. */
export interface PerformedSet {
  id: string;
  exerciseId: string;
  workoutId: string;
  order: number;
  weightKg: number;
  /** Repetitions, or seconds held when `timed`. */
  reps: number;
  type: SetType;
  completed: boolean;
  performedAt: number;
  /** The exercise is logged in seconds. */
  timed?: boolean;
}

export interface RecordEvent {
  kind: RecordKind;
  exerciseId: string;
  setId: string;
  workoutId: string;
  performedAt: number;
  value: number;
  /** Best value before this record. */
  previous: number;
  weightKg: number;
  reps: number;
}

export type ExerciseRecords = Partial<Record<RecordKind, RecordEvent>>;

/** Completed working sets with reps count; warm-ups never set records. */
export function isRecordEligible(set: Pick<PerformedSet, 'completed' | 'type' | 'reps'>): boolean {
  return set.completed && set.type !== 'warmup' && set.reps > 0;
}

type ValuedSet = Pick<PerformedSet, 'weightKg' | 'reps' | 'timed'>;

/** What a set is worth for a kind of record; 0 means it does not compete. */
export function recordValue(kind: RecordKind, set: ValuedSet): number {
  if (set.timed) {
    if (kind === 'duration') return set.reps;
    return kind === 'weight' ? set.weightKg : 0;
  }
  switch (kind) {
    case 'weight':
      return set.weightKg;
    case 'oneRepMax':
      return estimateOneRepMax(set.weightKg, set.reps);
    case 'setVolume':
      return roundTo2(set.weightKg * set.reps);
    case 'reps':
      return set.weightKg === 0 ? set.reps : 0;
    case 'duration':
      return 0;
  }
}

/** Best set of a group for a kind (ties: the earliest in the workout). */
function bestSet<T extends ValuedSet & Pick<PerformedSet, 'order'>>(
  sets: readonly T[],
  kind: RecordKind,
): T | undefined {
  let best: T | undefined;
  for (const set of sets) {
    const value = recordValue(kind, set);
    if (value <= 0) continue;
    if (
      !best ||
      value > recordValue(kind, best) ||
      (value === recordValue(kind, best) && set.order < best.order)
    ) {
      best = set;
    }
  }
  return best;
}

function groupByWorkout(sets: readonly PerformedSet[]): PerformedSet[][] {
  const groups = new Map<string, PerformedSet[]>();
  for (const set of [...sets].sort((a, b) => a.performedAt - b.performedAt)) {
    const group = groups.get(set.workoutId);
    if (group) group.push(set);
    else groups.set(set.workoutId, [set]);
  }
  return [...groups.values()];
}

const toEvent = (kind: RecordKind, set: PerformedSet, previous: number): RecordEvent => ({
  kind,
  exerciseId: set.exerciseId,
  setId: set.id,
  workoutId: set.workoutId,
  performedAt: set.performedAt,
  value: recordValue(kind, set),
  previous,
  weightKg: set.weightKg,
  reps: set.reps,
});

/**
 * Chronological list of personal records. The first session of an exercise is
 * the baseline, not a record; afterwards each workout can set at most one
 * record per kind and exercise (its best set), when it beats every earlier
 * workout. Value 0 never counts.
 */
export function findRecordEvents(sets: readonly PerformedSet[]): RecordEvent[] {
  const eligible = sets.filter(isRecordEligible);
  const bests = new Map<string, number>(); // `${exerciseId}:${kind}` -> best value so far
  const events: RecordEvent[] = [];

  const byExercise = new Map<string, PerformedSet[]>();
  for (const set of eligible) {
    const list = byExercise.get(set.exerciseId);
    if (list) list.push(set);
    else byExercise.set(set.exerciseId, [set]);
  }

  for (const [exerciseId, exerciseSets] of byExercise) {
    for (const workoutSets of groupByWorkout(exerciseSets)) {
      for (const kind of RECORD_KINDS) {
        const best = bestSet(workoutSets, kind);
        if (!best) continue;
        const value = recordValue(kind, best);
        const key = `${exerciseId}:${kind}`;
        const previous = bests.get(key);
        if (previous !== undefined && value > previous) {
          events.push(toEvent(kind, best, previous));
        }
        if (previous === undefined || value > previous) bests.set(key, value);
      }
    }
  }

  return events.sort((a, b) => a.performedAt - b.performedAt);
}

/** All-time best per kind for one exercise (including the baseline session). */
export function currentRecords(sets: readonly PerformedSet[]): ExerciseRecords {
  const eligible = sets.filter(isRecordEligible);
  const records: ExerciseRecords = {};
  for (const kind of RECORD_KINDS) {
    const best = bestSet(eligible, kind);
    if (best) records[kind] = toEvent(kind, best, 0);
  }
  return records;
}

type LiveSet = Pick<
  PerformedSet,
  'id' | 'exerciseId' | 'order' | 'weightKg' | 'reps' | 'type' | 'completed' | 'timed'
>;

/**
 * Records being set in the workout in progress: for each exercise and kind,
 * the best completed set of today when it beats every previous workout.
 * Returns setId -> kinds, for the trophy badge.
 */
export function liveRecords(
  previousSets: readonly LiveSet[],
  currentSets: readonly LiveSet[],
): Map<string, RecordKind[]> {
  const result = new Map<string, RecordKind[]>();
  const exerciseIds = new Set(currentSets.map((set) => set.exerciseId));

  for (const exerciseId of exerciseIds) {
    const before = previousSets.filter((s) => s.exerciseId === exerciseId && isRecordEligible(s));
    const today = currentSets.filter((s) => s.exerciseId === exerciseId && isRecordEligible(s));

    for (const kind of RECORD_KINDS) {
      const previousBest = Math.max(0, ...before.map((set) => recordValue(kind, set)));
      if (previousBest === 0) continue; // first time: baseline, no record
      const best = bestSet(today, kind);
      if (best && recordValue(kind, best) > previousBest) {
        result.set(best.id, [...(result.get(best.id) ?? []), kind]);
      }
    }
  }
  return result;
}
