import type { RouteObject } from 'react-router-dom';
import { AddExercisePage } from './pages/AddExercisePage';
import { HistoryAddExercisePage } from './pages/HistoryAddExercisePage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { RootLayout, type RouteHandle } from './pages/RootLayout';
import { WorkoutDetailPage } from './pages/WorkoutDetailPage';
import { WorkoutPage } from './pages/WorkoutPage';

const withTabs: RouteHandle = { tabs: true };

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      { path: '/', element: <HomePage />, handle: withTabs },
      { path: '/workout', element: <WorkoutPage /> },
      { path: '/workout/add', element: <AddExercisePage /> },
      { path: '/history', element: <HistoryPage />, handle: withTabs },
      { path: '/history/:workoutId', element: <WorkoutDetailPage /> },
      { path: '/history/:workoutId/add', element: <HistoryAddExercisePage /> },
    ],
  },
];
