import { useState } from 'react';
import { Outlet, useMatches } from 'react-router-dom';
import { DockSlotContext } from '@/components/dockSlot';
import { TabBar } from '@/components/TabBar';
import { ToastHost } from '@/components/ToastHost';
import { PwaStatus } from '@/features/pwa/PwaStatus';
import { DemoBanner } from '@/features/settings/DemoBanner';
import { useDemoData } from '@/features/settings/useDemoData';
import { useDemoDeepLink } from '@/features/settings/useDemoDeepLink';
import { RestTimerBar } from '@/features/workout/RestTimerBar';

export interface RouteHandle {
  /** Show the bottom tab bar on this route. */
  tabs?: boolean;
}

const hasTabs = (handle: unknown): boolean =>
  typeof handle === 'object' && handle !== null && (handle as RouteHandle).tabs === true;

/**
 * Shell shared by every page: content plus a bottom dock with the toast, the
 * rest timer (visible while navigating), the demo notice, the screen's own
 * actions and, on top-level pages, the tab bar.
 */
export function RootLayout() {
  const showTabs = useMatches().some((match) => hasTabs(match.handle));
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const demo = useDemoData();
  useDemoDeepLink();

  return (
    <DockSlotContext.Provider value={slot}>
      <Outlet />
      {/* Room to scroll the end of the page above the demo notice. */}
      {demo.loaded && <div aria-hidden="true" className="h-11" />}
      <div className="fixed inset-x-0 bottom-0 z-40">
        <PwaStatus />
        <ToastHost />
        <RestTimerBar />
        <DemoBanner demo={demo} />
        <div ref={setSlot} />
        {showTabs && <TabBar />}
        {/* Opaque strip behind the iPhone home indicator, so content never shows through. */}
        <div aria-hidden="true" className="h-[env(safe-area-inset-bottom)] bg-slate-950" />
      </div>
    </DockSlotContext.Provider>
  );
}
