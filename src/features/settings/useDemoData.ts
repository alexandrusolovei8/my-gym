import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback } from 'react';
import { db } from '@/db';
import { hasDemoData, loadDemoData, removeDemoData } from '@/db/demo/demo';

export interface DemoData {
  /** `undefined` while loading. */
  loaded: boolean | undefined;
  /** No workout at all yet (real or demo): a good moment to offer the demo. */
  empty: boolean | undefined;
  load: () => Promise<void>;
  remove: () => Promise<void>;
}

/** Sample data to try the app (and show it in a portfolio) without training first. */
export function useDemoData(): DemoData {
  const loaded = useLiveQuery(() => hasDemoData(db), []);
  const empty = useLiveQuery(async () => (await db.workouts.count()) === 0, []);
  const load = useCallback(() => loadDemoData(db), []);
  const remove = useCallback(() => removeDemoData(db), []);
  return { loaded, empty, load, remove };
}
