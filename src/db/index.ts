import { GymLogDB } from './database';
import { createRepositories } from './repositories';
import { seedExercises } from './seed/seedExercises';

/** App-wide database and repositories. Tests create their own instances instead. */
export const db = new GymLogDB();
export const repositories = createRepositories(db);

/** Opens the database and loads the built-in data. Safe to call on every start. */
export async function initDatabase(): Promise<void> {
  await seedExercises(db);
}

export { GymLogDB } from './database';
export { createRepositories, type Repositories } from './repositories';
export type * from './types';
