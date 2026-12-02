import { useLiveQuery } from 'dexie-react-hooks';
import { repositories } from '@/db';
import type { Routine, UUID } from '@/db/types';

export function useRoutines(): Routine[] | undefined {
  return useLiveQuery(() => repositories.routines.listByName(), []);
}

/** A routine by id: `undefined` while loading, `null` if missing or deleted. */
export function useRoutine(routineId: UUID | undefined): Routine | null | undefined {
  return useLiveQuery(
    async () => (routineId ? ((await repositories.routines.getById(routineId)) ?? null) : null),
    [routineId],
  );
}
