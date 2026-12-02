import { Outlet, useMatches } from 'react-router-dom';
import { TabBar } from '@/components/TabBar';
import { ToastHost } from '@/components/ToastHost';
import { PwaStatus } from '@/features/pwa/PwaStatus';
import { RestTimerBar } from '@/features/workout/RestTimerBar';

export interface RouteHandle {
  /** Show the bottom tab bar on this route. */
  tabs?: boolean;
}

const hasTabs = (handle: unknown): boolean =>
  typeof handle === 'object' && handle !== null && (handle as RouteHandle).tabs === true;

/**
 * Shell shared by every page: content plus a bottom dock with the toast, the
 * rest timer (visible while navigating) and, on top-level pages, the tab bar.
 */
export function RootLayout() {
  const showTabs = useMatches().some((match) => hasTabs(match.handle));

  return (
    <>
      <Outlet />
      <div className="fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)]">
        <PwaStatus />
        <ToastHost />
        <RestTimerBar />
        {showTabs && <TabBar />}
      </div>
    </>
  );
}
