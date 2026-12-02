import { useState } from 'react';

/** Test double for `virtual:pwa-register/react`, which only exists in real builds. */
export const pwaStub = {
  needRefresh: false,
  offlineReady: false,
  updateServiceWorker: vi.fn<(reload?: boolean) => Promise<void>>(() => Promise.resolve()),
};

export function useRegisterSW() {
  const needRefresh = useState(pwaStub.needRefresh);
  const offlineReady = useState(pwaStub.offlineReady);
  return {
    needRefresh,
    offlineReady,
    updateServiceWorker: pwaStub.updateServiceWorker,
  };
}
