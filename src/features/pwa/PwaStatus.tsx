import { useEffect } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { Button } from '@/components/Button';
import { useToastStore } from '@/components/toastStore';
import { strings } from '@/lib/strings';

/**
 * Registers the service worker and tells the user about it:
 * - once the app is cached: a short "ready offline" toast;
 * - when a new version is waiting: a banner to update (never automatic, so a
 *   reload never interrupts a set).
 */
export function PwaStatus() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW();
  const showToast = useToastStore((state) => state.show);

  useEffect(() => {
    if (!offlineReady) return;
    showToast({ message: strings.pwa.offlineReady });
    setOfflineReady(false);
  }, [offlineReady, setOfflineReady, showToast]);

  if (!needRefresh) return null;

  return (
    <div className="px-3 pb-2">
      <div
        role="alert"
        className="mx-auto flex max-w-md items-center gap-2 rounded-xl border border-emerald-500/40 bg-slate-900 p-2 pl-4 shadow-lg"
      >
        <p className="flex-1 text-sm text-slate-100">{strings.pwa.updateAvailable}</p>
        <Button
          variant="ghost"
          onClick={() => {
            setNeedRefresh(false);
          }}
        >
          {strings.pwa.later}
        </Button>
        <Button onClick={() => void updateServiceWorker(true)}>{strings.pwa.update}</Button>
      </div>
    </div>
  );
}
