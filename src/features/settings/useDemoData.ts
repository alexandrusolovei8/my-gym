import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';
import { db } from '@/db';
import { hasDemoData, removeDemoData } from '@/db/demo/demoIds';

export interface DemoData {
  /** `undefined` while loading. */
  loaded: boolean | undefined;
  /**
   * No workout to show (real or demo): a good moment to offer the demo.
   * Discarded and deleted workouts do not count.
   */
  empty: boolean | undefined;
  load: () => Promise<void>;
  remove: () => Promise<void>;
}

/** Sample data to try the app (and show it in a portfolio) without training first. */
export function useDemoData(): DemoData {
  const loaded = useLiveQuery(() => hasDemoData(db), []);
  const empty = useLiveQuery(
    async () => (await db.workouts.filter((w) => w.deletedAt === undefined).count()) === 0,
    [],
  );
  const load = useCallback(async () => {
    // Loaded on demand: the generator and the import code are only needed here.
    const { loadDemoData } = await import('@/db/demo/demo');
    await loadDemoData(db);
  }, []);
  const remove = useCallback(() => removeDemoData(db), []);
  return { loaded, empty, load, remove };
}
