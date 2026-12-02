import { useLiveQuery } from 'dexie-react-hooks';
import { repositories } from '@/db';
import type { ExerciseSearch } from '@/db/repositories';
import type { Exercise } from '@/db/types';

export function useExerciseSearch(filters: ExerciseSearch): Exercise[] | undefined {
  const { query, muscleGroup, equipment, isCustom } = filters;
  return useLiveQuery(
    () =>
      repositories.exercises.search({
        ...(query !== undefined && { query }),
        ...(muscleGroup !== undefined && { muscleGroup }),
        ...(equipment !== undefined && { equipment }),
        ...(isCustom !== undefined && { isCustom }),
      }),
    [query, muscleGroup, equipment, isCustom],
  );
}
