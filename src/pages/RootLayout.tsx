import { Outlet } from 'react-router-dom';
import { RestTimerBar } from '@/features/workout/RestTimerBar';

/** Shell shared by every page. The rest timer stays visible while navigating. */
export function RootLayout() {
  return (
    <>
      <Outlet />
      <RestTimerBar />
    </>
  );
}
