import { repositories, type Repositories } from '@/db';
import type { Routine, RoutineItem, UUID } from '@/db/types';
import { groupSetsByExercise } from '@/lib/groupSets';
import {
  appendItem,
  insertItem,
  itemsFromWorkout,
  normalizeOrder,
  moveItem,
  replaceItem,
  removeItem,
  updateItemTargets,
} from '@/lib/routineItems';

/** Routine use cases. Every item change is a transactional read-modify-write. */
export function createRoutineActions(repos: Repositories) {
  const changeItems = (routineId: UUID, change: (items: Routine['items']) => Routine['items']) =>
    repos.routines.modify(routineId, (routine) => ({ items: change(routine.items) }));

  return {
    async createRoutine(name: string): Promise<Routine> {
      return repos.routines.create({ name: name.trim(), items: [] });
    },

    async rename(routineId: UUID, name: string): Promise<void> {
      const trimmed = name.trim();
      if (trimmed === '') return;
      await repos.routines.update(routineId, { name: trimmed });
    },

    async addExercise(routineId: UUID, exerciseId: UUID): Promise<void> {
      await changeItems(routineId, (items) => appendItem(items, exerciseId));
    },

    /** Removes an exercise. Returns the removed item (for `restoreItem`), if any. */
    async removeExercise(routineId: UUID, exerciseId: UUID): Promise<RoutineItem | undefined> {
      let removed: RoutineItem | undefined;
      await changeItems(routineId, (items) => {
        removed = normalizeOrder(items).find((item) => item.exerciseId === exerciseId);
        return removeItem(items, exerciseId);
      });
      return removed;
    },

    async restoreItem(routineId: UUID, item: RoutineItem): Promise<void> {
      await changeItems(routineId, (items) => insertItem(items, item));
    },

    async moveExercise(routineId: UUID, exerciseId: UUID, direction: -1 | 1): Promise<void> {
      await changeItems(routineId, (items) => moveItem(items, exerciseId, direction));
    },

    async stepTargetSets(routineId: UUID, exerciseId: UUID, delta: number): Promise<void> {
      await changeItems(routineId, (items) => {
        const current = items.find((item) => item.exerciseId === exerciseId);
        const targetSets = (current?.targetSets ?? 1) + delta;
        return updateItemTargets(items, exerciseId, { targetSets });
      });
    },

    async setTargets(
      routineId: UUID,
      exerciseId: UUID,
      targets: { targetSets?: number; targetReps?: string },
    ): Promise<void> {
      await changeItems(routineId, (items) => updateItemTargets(items, exerciseId, targets));
    },

    async deleteRoutine(routineId: UUID): Promise<void> {
      await repos.routines.softDelete(routineId);
    },

    async restoreRoutine(routineId: UUID): Promise<void> {
      await repos.routines.restore(routineId);
    },

    async replaceExercise(routineId: UUID, fromId: UUID, toId: UUID): Promise<void> {
      await changeItems(routineId, (items) => replaceItem(items, fromId, toId));
    },

    /** "Guardar como rutina": a new routine with the exercises of a workout. */
    async createFromWorkout(workoutId: UUID, name: string): Promise<Routine> {
      const sets = await repos.sets.listByWorkout(workoutId);
      const workout = await repos.workouts.getById(workoutId);
      return repos.routines.create({
        name: name.trim(),
        items: itemsFromWorkout(groupSetsByExercise(sets, workout?.exerciseOrder)),
      });
    },
  };
}

export type RoutineActions = ReturnType<typeof createRoutineActions>;

export const routineActions = createRoutineActions(repositories);
