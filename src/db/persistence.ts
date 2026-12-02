export type PersistenceResult = 'granted' | 'denied' | 'unsupported';

let pending: Promise<PersistenceResult> | undefined;

/**
 * Asks the browser to keep this site's data (IndexedDB) even under storage
 * pressure. Best called from a user gesture (e.g. starting a workout), which
 * makes browsers more willing to grant it. Only asks once per session.
 */
export function ensurePersistentStorage(
  // `navigator.storage` is missing in old browsers and in insecure (http) contexts.
  storage: Partial<Pick<StorageManager, 'persist' | 'persisted'>> = (
    navigator as Partial<Navigator>
  ).storage ?? {},
): Promise<PersistenceResult> {
  pending ??= (async () => {
    const { persist, persisted } = storage;
    if (typeof persist !== 'function' || typeof persisted !== 'function') return 'unsupported';
    try {
      if (await persisted.call(storage)) return 'granted';
      return (await persist.call(storage)) ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  })();
  return pending;
}

/** Test helper: forget the cached answer. */
export function resetPersistentStorageRequest(): void {
  pending = undefined;
}
