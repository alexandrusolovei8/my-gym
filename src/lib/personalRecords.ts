import type { SetType } from '@/db/types';
import { roundTo2 } from './math';
import { estimateOneRepMax } from './oneRepMax';

export const RECORD_KINDS = ['weight', 'oneRepMax', 'setVolume'] as const;
export type RecordKind = (typeof RECORD_KINDS)[number];

/** A set with the start time of the workout it belongs to. */
export interface PerformedSet {
  id: string;
  exerciseId: string;
  workoutId: string;
  order: number;
  weightKg: number;
  reps: number;
  type: SetType;
  completed: boolean;
  performedAt: number;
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

export function recordValue(
  kind: RecordKind,
  set: Pick<PerformedSet, 'weightKg' | 'reps'>,
): number {
  switch (kind) {
    case 'weight':
      return set.weightKg;
    case 'oneRepMax':
      return estimateOneRepMax(set.weightKg, set.reps);
    case 'setVolume':
      return roundTo2(set.weightKg * set.reps);
  }
}

/** Best set of a group for a kind (ties: the earliest in the workout). */
function bestSet<T extends Pick<PerformedSet, 'weightKg' | 'reps' | 'order'>>(
  sets: readonly T[],
  kind: RecordKind,
): T | undefined {
  let best: T | undefined;
  for (const set of sets) {
    const value = recordValue(kind, set);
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
          events.push({
            kind,
            exerciseId,
            setId: best.id,
            workoutId: best.workoutId,
            performedAt: best.performedAt,
            value,
            previous,
            weightKg: best.weightKg,
            reps: best.reps,
          });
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
    if (!best || recordValue(kind, best) <= 0) continue;
    records[kind] = {
      kind,
      exerciseId: best.exerciseId,
      setId: best.id,
      workoutId: best.workoutId,
      performedAt: best.performedAt,
      value: recordValue(kind, best),
      previous: 0,
      weightKg: best.weightKg,
      reps: best.reps,
    };
  }
  return records;
}

type LiveSet = Pick<
  PerformedSet,
  'id' | 'exerciseId' | 'order' | 'weightKg' | 'reps' | 'type' | 'completed'
>;

/**
 * Records being set in the workout in progress: for each exercise and kind,
 * the best completed set of today when it beats every previous workout.
 * Returns setId -> kinds, for the 🏆 badge.
 */
export function liveRecords(
  previousSets: readonly LiveSet[],
  currentSets: readonly LiveSet[],
): Map<string, RecordKind[]> {
  const result = new Map<string, RecordKind[]>();
  const exerciseIds = new Set(currentSets.map((set) => set.exerciseId));

  for (const exerciseId of exerciseIds) {
    const before = previousSets.filter((s) => s.exerciseId === exerciseId && isRecordEligible(s));
    if (before.length === 0) continue; // first time: baseline, no record
    const today = currentSets.filter((s) => s.exerciseId === exerciseId && isRecordEligible(s));

    for (const kind of RECORD_KINDS) {
      const previousBest = Math.max(...before.map((set) => recordValue(kind, set)));
      const best = bestSet(today, kind);
      if (best && recordValue(kind, best) > previousBest) {
        result.set(best.id, [...(result.get(best.id) ?? []), kind]);
      }
    }
  }
  return result;
}
