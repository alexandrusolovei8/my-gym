import { compareEs, normalizeText } from '@/lib/text';
import type { Equipment, Exercise, MuscleGroup } from '../types';
import { isActive, Repository } from './Repository';

export interface ExerciseSearch {
  /** Matches any part of the name, ignoring case and accents. */
  query?: string;
  muscleGroup?: MuscleGroup;
  equipment?: Equipment;
  /** `true` = only custom, `false` = only built-in, omitted = both. */
  isCustom?: boolean;
}

export class ExerciseRepository extends Repository<Exercise> {
  /** Active exercises matching every given filter, sorted by name. */
  async search(filters: ExerciseSearch = {}): Promise<Exercise[]> {
    const query = filters.query ? normalizeText(filters.query) : '';

    const collection = filters.muscleGroup
      ? this.table.where('muscleGroup').equals(filters.muscleGroup)
      : this.table.toCollection();

    const results = await collection
      .filter(
        (exercise) =>
          isActive(exercise) &&
          (filters.equipment === undefined || exercise.equipment === filters.equipment) &&
          (filters.isCustom === undefined || exercise.isCustom === filters.isCustom) &&
          (query === '' || normalizeText(exercise.name).includes(query)),
      )
      .toArray();

    return results.sort((a, b) => compareEs(a.name, b.name));
  }

  /** Ids of exercises logged in seconds (their sets have no volume or 1RM). */
  async timedIds(): Promise<Set<string>> {
    const timed = await this.table.filter((exercise) => exercise.measure === 'time').toArray();
    return new Set(timed.map((exercise) => exercise.id));
  }
}
