import { useEffect } from 'react';

/**
 * Keeps the screen on while `active`, where the Screen Wake Lock API exists.
 * The browser drops the lock when the page is hidden, so it is requested again
 * on return. Unsupported browsers and refusals (e.g. low battery) are ignored.
 */
export function useWakeLock(active: boolean): void {
  useEffect(() => {
    const { wakeLock } = navigator as Partial<Navigator>;
    if (!active || !wakeLock) return;
    const state = { cancelled: false, pending: false };
    let sentinel: WakeLockSentinel | undefined;

    const acquire = async () => {
      if (state.pending || document.visibilityState !== 'visible') return;
      if (sentinel && !sentinel.released) return;
      state.pending = true;
      try {
        const next = await wakeLock.request('screen');
        if (state.cancelled) await next.release();
        else sentinel = next;
      } catch {
        // Not granted: the app works the same, the screen just may turn off.
      } finally {
        state.pending = false;
      }
    };
    const onVisible = () => void acquire();

    void acquire();
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      state.cancelled = true;
      document.removeEventListener('visibilitychange', onVisible);
      void sentinel?.release().catch(() => undefined);
    };
  }, [active]);
}
