import { repositories, type Repositories } from '@/db';
import type { Exercise, MuscleGroup, UUID, Workout, WorkoutSet } from '@/db/types';
import { suggestNextSet } from '@/lib/prefill';

export type SetPatch = Partial<Pick<WorkoutSet, 'weightKg' | 'reps' | 'type' | 'completed'>>;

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
        type: 'normal',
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

    /** Relative change from a stepper button (+/-), safe against fast repeated taps. */
    async stepSet(setId: UUID, field: 'weightKg' | 'reps', delta: number): Promise<WorkoutSet> {
      return repos.sets.increment(setId, field, delta);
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

    async removeExercise(workoutId: UUID, exerciseId: UUID): Promise<void> {
      const sets = await setsOfExercise(workoutId, exerciseId);
      await Promise.all(sets.map((set) => repos.sets.softDelete(set.id)));
    },

    async finishWorkout(workoutId: UUID, options: FinishOptions): Promise<void> {
      if (options.discardIncomplete) {
        const sets = await repos.sets.listByWorkout(workoutId);
        await Promise.all(
          sets.filter((set) => !set.completed).map((set) => repos.sets.softDelete(set.id)),
        );
      }
      await repos.workouts.update(workoutId, { endedAt: Date.now() });
    },

    async discardWorkout(workoutId: UUID): Promise<void> {
      const sets = await repos.sets.listByWorkout(workoutId);
      await Promise.all(sets.map((set) => repos.sets.softDelete(set.id)));
      await repos.workouts.softDelete(workoutId);
    },

    async createCustomExercise(
      name: string,
      muscleGroup: MuscleGroup = 'other',
    ): Promise<Exercise> {
      return repos.exercises.create({
        name: name.trim(),
        muscleGroup,
        equipment: 'other',
        isCustom: true,
      });
    },
  };
}

export type WorkoutActions = ReturnType<typeof createWorkoutActions>;

export const workoutActions = createWorkoutActions(repositories);
