import { useLiveQuery } from 'dexie-react-hooks';
import { repositories } from '@/db';

/** Number of active exercises in the catalogue; `undefined` while loading. */
export function useExerciseCount(): number | undefined {
  return useLiveQuery(() => repositories.exercises.count(), []);
}
