import { repositories, type Repositories } from '@/db';
import type { Exercise, MuscleGroup, SetMeasure, UUID, Workout, WorkoutSet } from '@/db/types';
import { suggestNextSet, type SetValues } from '@/lib/prefill';
import { minRepsFromTarget } from '@/lib/routineItems';
import { stepWeightKg, type WeightUnit } from '@/lib/units';
import { moveId } from '@/lib/groupSets';

export type SetPatch = Partial<Pick<WorkoutSet, 'weightKg' | 'reps' | 'type' | 'completed'>>;

/** A set's weight before a bulk change, so it can be undone. */
export interface PreviousWeight {
  setId: UUID;
  weightKg: number;
}

/** What `deleteWorkout` removed, so it can be undone exactly. */
export interface DeletedWorkout {
  workoutId: UUID;
  setIds: UUID[];
}

export interface FinishOptions {
  /** Soft-delete the sets that were never marked as completed. */
  discardIncomplete: boolean;
}

/**
 * Use cases of the active workout screen. All writes go straight to IndexedDB,
 * so a reload never loses data.
 */
export function createWorkoutActions(repos: Repositories) {
  const setsOfExercise = async (workoutId: UUID, exerciseId: UUID) =>
    (await repos.sets.listByWorkout(workoutId)).filter((set) => set.exerciseId === exerciseId);

  const nextOrder = (sets: readonly WorkoutSet[]) =>
    sets.reduce((max, set) => Math.max(max, set.order), -1) + 1;

  return {
    /** Returns the workout in progress or starts a new empty one. */
    async startWorkout(): Promise<Workout> {
      const current = await repos.workouts.getInProgress();
      return current ?? repos.workouts.create({ startedAt: Date.now() });
    },

    /**
     * Starts a workout from a routine: its exercises in order, each with its
     * target number of sets prefilled from the last session. If a workout is
     * already in progress, that one is returned untouched.
     */
    async startFromRoutine(routineId: UUID): Promise<Workout> {
      const current = await repos.workouts.getInProgress();
      if (current) return current;

      const routine = await repos.routines.getById(routineId);
      if (!routine) throw new Error(`Routine ${routineId} not found`);

      const workout = await repos.workouts.create({ startedAt: Date.now(), routineId });
      const items = [...routine.items].sort((a, b) => a.order - b.order);
      for (const item of items) {
        const last = await repos.sets.getLastSession(item.exerciseId, {
          excludeWorkoutId: workout.id,
        });
        // Without history, start from the routine's rep target (e.g. 8 for "8-12").
        const fallback: SetValues[] = last
          ? []
          : [{ weightKg: 0, reps: minRepsFromTarget(item.targetReps) ?? 0 }];
        const created: SetValues[] = [];
        for (let order = 0; order < Math.max(1, item.targetSets ?? 1); order++) {
          const values = suggestNextSet(last?.sets ?? fallback, created);
          created.push(values);
          await repos.sets.create({
            workoutId: workout.id,
            exerciseId: item.exerciseId,
            order,
            ...values,
            type: values.type ?? 'normal',
            completed: false,
          });
        }
      }
      return workout;
    },

    async updateNotes(workoutId: UUID, notes: string): Promise<void> {
      const trimmed = notes.trim();
      await repos.workouts.modify(workoutId, () => ({ notes: trimmed }));
    },

    /** Soft-deletes a workout and its sets. Returns what it removed for `restoreWorkout`. */
    async deleteWorkout(workoutId: UUID): Promise<DeletedWorkout> {
      const sets = await repos.sets.listByWorkout(workoutId);
      await Promise.all(sets.map((set) => repos.sets.softDelete(set.id)));
      await repos.workouts.softDelete(workoutId);
      return { workoutId, setIds: sets.map((set) => set.id) };
    },

    /** Undoes `deleteWorkout` (sets deleted earlier one by one stay deleted). */
    async restoreWorkout(deleted: DeletedWorkout): Promise<void> {
      await repos.workouts.restore(deleted.workoutId);
      await Promise.all(deleted.setIds.map((id) => repos.sets.restore(id)));
    },

    /** Adds a set to an exercise, prefilled from the last session or the previous set. */
    async addSet(workoutId: UUID, exerciseId: UUID): Promise<WorkoutSet> {
      const [current, last] = await Promise.all([
        setsOfExercise(workoutId, exerciseId),
        repos.sets.getLastSession(exerciseId, { excludeWorkoutId: workoutId }),
      ]);
      const values = suggestNextSet(last?.sets ?? [], current);
      return repos.sets.create({
        workoutId,
        exerciseId,
        order: nextOrder(current),
        ...values,
        type: values.type ?? 'normal',
        completed: false,
      });
    },

    /** Adds an exercise to the workout with its first set (no-op if already there). */
    async addExercise(workoutId: UUID, exerciseId: UUID): Promise<void> {
      const current = await setsOfExercise(workoutId, exerciseId);
      if (current.length === 0) {
        await this.addSet(workoutId, exerciseId);
      }
    },

    /** Adds ±delta reps atomically, so fast taps are never lost. */
    async stepReps(setId: UUID, delta: number): Promise<WorkoutSet> {
      return repos.sets.increment(setId, 'reps', delta);
    },

    /** Adds ±delta in the display unit (2,5 kg or 5 lb) atomically; stored in kg. */
    async stepWeight(setId: UUID, delta: number, unit: WeightUnit): Promise<WorkoutSet> {
      return repos.sets.modify(setId, (current) => ({
        weightKg: stepWeightKg(current.weightKg, delta, unit),
      }));
    },

    async updateSet(setId: UUID, patch: SetPatch): Promise<WorkoutSet> {
      return repos.sets.update(setId, patch);
    },

    /** Appends a copy of the set (values and type, not completion) to its exercise. */
    async duplicateSet(setId: UUID): Promise<WorkoutSet | undefined> {
      const source = await repos.sets.getById(setId);
      if (!source) return undefined;
      const siblings = await setsOfExercise(source.workoutId, source.exerciseId);
      return repos.sets.create({
        workoutId: source.workoutId,
        exerciseId: source.exerciseId,
        order: nextOrder(siblings),
        weightKg: source.weightKg,
        reps: source.reps,
        type: source.type,
        completed: false,
      });
    },

    async deleteSet(setId: UUID): Promise<void> {
      await repos.sets.softDelete(setId);
    },

    /** Undo for `deleteSet`. */
    async restoreSet(setId: UUID): Promise<void> {
      await repos.sets.restore(setId);
    },

    /** Removes an exercise from a workout. Returns the set ids for `restoreSets`. */
    async removeExercise(workoutId: UUID, exerciseId: UUID): Promise<UUID[]> {
      const sets = await setsOfExercise(workoutId, exerciseId);
      await Promise.all(sets.map((set) => repos.sets.softDelete(set.id)));
      return sets.map((set) => set.id);
    },

    /** Undo for `removeExercise`: the exercise returns with its sets, in its place. */
    async restoreSets(setIds: readonly UUID[]): Promise<void> {
      await Promise.all(setIds.map((id) => repos.sets.restore(id)));
    },

    /** Sets or clears (`undefined`) the perceived effort of a set. */
    async setRpe(setId: UUID, rpe: number | undefined): Promise<WorkoutSet> {
      return repos.sets.rewrite(setId, ({ rpe: _previous, ...set }) => ({
        ...set,
        ...(rpe !== undefined && { rpe }),
      }));
    },

    /**
     * Copies a set's weight to the sets after it in the same exercise that are
     * still to be done. Returns the old weights for `restoreWeights`.
     */
    async applyWeightToRest(setId: UUID): Promise<PreviousWeight[]> {
      const source = await repos.sets.getById(setId);
      if (!source) return [];
      const targets = (await setsOfExercise(source.workoutId, source.exerciseId)).filter(
        (set) => set.order > source.order && !set.completed && set.weightKg !== source.weightKg,
      );
      await Promise.all(
        targets.map((set) => repos.sets.update(set.id, { weightKg: source.weightKg })),
      );
      return targets.map((set) => ({ setId: set.id, weightKg: set.weightKg }));
    },

    async restoreWeights(previous: readonly PreviousWeight[]): Promise<void> {
      await Promise.all(
        previous.map(({ setId, weightKg }) => repos.sets.update(setId, { weightKg })),
      );
    },

    /** Moves a finished workout to another date and/or changes its training time. */
    async updateSchedule(
      workoutId: UUID,
      schedule: { startedAt: number; durationMs: number },
    ): Promise<Workout> {
      return repos.workouts.rewrite(
        workoutId,
        ({ pausedAt: _pausedAt, pausedMs: _pausedMs, ...workout }) => ({
          ...workout,
          startedAt: schedule.startedAt,
          endedAt: schedule.startedAt + Math.max(0, schedule.durationMs),
        }),
      );
    },

    /** Bodyweight of the day, kept on the workout; `undefined` removes it. */
    async setBodyweight(workoutId: UUID, kg: number | undefined): Promise<Workout> {
      return repos.workouts.rewrite(workoutId, ({ bodyweightKg: _previous, ...workout }) => ({
        ...workout,
        ...(kg !== undefined && kg > 0 && { bodyweightKg: kg }),
      }));
    },

    /** Rest for one exercise; `undefined` goes back to the default from Settings. */
    async setExerciseRest(exerciseId: UUID, seconds: number | undefined): Promise<Exercise> {
      return repos.exercises.rewrite(exerciseId, ({ restSeconds: _previous, ...exercise }) => ({
        ...exercise,
        ...(seconds !== undefined && { restSeconds: seconds }),
      }));
    },

    async finishWorkout(workoutId: UUID, options: FinishOptions): Promise<void> {
      if (options.discardIncomplete) {
        const sets = await repos.sets.listByWorkout(workoutId);
        await Promise.all(
          sets.filter((set) => !set.completed).map((set) => repos.sets.softDelete(set.id)),
        );
      }
      // A pause still open at the end is not training time.
      const now = Date.now();
      await repos.workouts.resume(workoutId, now);
      await repos.workouts.update(workoutId, { endedAt: now });
    },

    /**
     * Moves an exercise one place up or down. `shownOrder` is the order on
     * screen, so exercises never reordered before are included.
     */
    async moveExercise(
      workoutId: UUID,
      shownOrder: readonly UUID[],
      exerciseId: UUID,
      direction: -1 | 1,
    ): Promise<Workout> {
      return repos.workouts.update(workoutId, {
        exerciseOrder: moveId(shownOrder, exerciseId, direction),
      });
    },

    /**
     * Swaps an exercise for another one, keeping its sets (weights, reps,
     * completion) and its place. If the new one is already in the workout,
     * the sets are appended to it.
     */
    async replaceExercise(workoutId: UUID, fromId: UUID, toId: UUID): Promise<void> {
      if (fromId === toId) return;
      const moving = (await setsOfExercise(workoutId, fromId)).sort((a, b) => a.order - b.order);
      const base = nextOrder(await setsOfExercise(workoutId, toId));
      await Promise.all(
        moving.map((set, index) =>
          repos.sets.update(set.id, { exerciseId: toId, order: base + index }),
        ),
      );
      await repos.workouts.modify(workoutId, (workout) =>
        workout.exerciseOrder
          ? {
              exerciseOrder: [
                ...new Set(workout.exerciseOrder.map((id) => (id === fromId ? toId : id))),
              ],
            }
          : {},
      );
    },

    async setExerciseMuscleGroup(exerciseId: UUID, muscleGroup: MuscleGroup): Promise<Exercise> {
      return repos.exercises.update(exerciseId, { muscleGroup });
    },

    /** Log an exercise in seconds (holds) or reps, everywhere. */
    async setExerciseMeasure(exerciseId: UUID, measure: SetMeasure): Promise<Exercise> {
      return repos.exercises.update(exerciseId, { measure });
    },

    async pauseWorkout(workoutId: UUID): Promise<Workout> {
      return repos.workouts.pause(workoutId, Date.now());
    },

    async resumeWorkout(workoutId: UUID): Promise<Workout> {
      return repos.workouts.resume(workoutId, Date.now());
    },

    async discardWorkout(workoutId: UUID): Promise<void> {
      await this.deleteWorkout(workoutId);
    },

    async createCustomExercise(
      name: string,
      muscleGroup: MuscleGroup = 'other',
      measure: SetMeasure = 'reps',
    ): Promise<Exercise> {
      return repos.exercises.create({
        name: name.trim(),
        muscleGroup,
        equipment: 'other',
        isCustom: true,
        ...(measure === 'time' && { measure }),
      });
    },
  };
}

export type WorkoutActions = ReturnType<typeof createWorkoutActions>;

export const workoutActions = createWorkoutActions(repositories);
