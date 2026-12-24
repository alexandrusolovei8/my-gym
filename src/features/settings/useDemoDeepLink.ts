import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { guard } from '@/components/guard';
import { useToastStore } from '@/components/toastStore';
import { db, initDatabase } from '@/db';
import { hasDemoData } from '@/db/demo/demoIds';
import { strings } from '@/lib/strings';

let pending: Promise<void> | undefined;

/** Loads the demo, but never on top of somebody's own training log. */
async function openDemo(): Promise<void> {
  if (await hasDemoData(db)) return;
  if ((await db.workouts.filter((w) => w.deletedAt === undefined).count()) > 0) {
    useToastStore.getState().show({ message: strings.demo.skipped });
    return;
  }
  await initDatabase(); // The demo trains the built-in exercises.
  const { loadDemoData } = await import('@/db/demo/demo');
  await loadDemoData(db);
}

/**
 * `?demo=1` (a link to share) opens the app already filled with sample data.
 * The parameter is then removed, so a reload after leaving the demo stays clean.
 */
export function useDemoDeepLink(): void {
  const [params, setParams] = useSearchParams();
  const requested = params.get('demo') === '1';

  useEffect(() => {
    if (!requested) return;
    // Shared so that a re-run of the effect cannot load the demo twice.
    pending ??= openDemo().finally(() => {
      pending = undefined;
    });
    void guard(
      pending.then(() => {
        setParams(
          (current) => {
            current.delete('demo');
            return current;
          },
          { replace: true },
        );
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per request
  }, [requested]);
}
