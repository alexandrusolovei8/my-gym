import { useCallback, useEffect, useState } from 'react';
import { requestPersistentStorage, type PersistenceResult } from '@/db/persistence';

export interface StorageStatus {
  persistence: PersistenceResult | undefined;
  usageBytes: number | undefined;
  request: () => Promise<void>;
}

const storageManager = (): Partial<StorageManager> =>
  (navigator as Partial<Navigator>).storage ?? {};

/** Whether IndexedDB is protected from eviction, and how much space the app uses. */
export function useStorageStatus(): StorageStatus {
  const [persistence, setPersistence] = useState<PersistenceResult | undefined>();
  const [usageBytes, setUsageBytes] = useState<number | undefined>();

  useEffect(() => {
    const storage = storageManager();
    const effect = { cancelled: false };
    void (async () => {
      const persisted =
        typeof storage.persisted === 'function' ? await storage.persisted() : undefined;
      const estimate =
        typeof storage.estimate === 'function' ? await storage.estimate() : undefined;
      if (effect.cancelled) return;
      setPersistence(persisted === undefined ? 'unsupported' : persisted ? 'granted' : 'denied');
      setUsageBytes(estimate?.usage);
    })();
    return () => {
      effect.cancelled = true;
    };
  }, []);

  const request = useCallback(async () => {
    setPersistence(await requestPersistentStorage());
  }, []);

  return { persistence, usageBytes, request };
}
