import type { GymLogDB } from '../database';

/**
 * Every demo row has an id with this prefix, so it can be removed without
 * touching real data. Kept apart from the generator so checking for demo data
 * does not pull the backup code (and Zod) into the main bundle.
 */
export const DEMO_ID_PREFIX = 'demo-';

/** Whether any demo row is present. */
export async function hasDemoData(db: GymLogDB): Promise<boolean> {
  const counts = await Promise.all(
    [db.workouts, db.routines].map((table) => table.where('id').startsWith(DEMO_ID_PREFIX).count()),
  );
  return counts.some((count) => count > 0);
}

/**
 * Deletes every demo row for good (not a soft delete: demo data must not
 * linger in backups). Real data, including workouts edited by hand, stays.
 */
export async function removeDemoData(db: GymLogDB): Promise<void> {
  await db.transaction('rw', [db.routines, db.workouts, db.sets], async () => {
    await Promise.all([
      ...[db.routines, db.workouts, db.sets].map((table) =>
        table.where('id').startsWith(DEMO_ID_PREFIX).delete(),
      ),
      // Sets the user added by hand to a demo workout.
      db.sets.where('workoutId').startsWith(DEMO_ID_PREFIX).delete(),
    ]);
  });
}
