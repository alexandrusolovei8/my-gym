import type { RouteObject } from 'react-router-dom';
import { strings } from './lib/strings';
import { AddExercisePage } from './pages/AddExercisePage';
import { ErrorPage } from './pages/ErrorPage';
import { HistoryAddExercisePage } from './pages/HistoryAddExercisePage';
import { HistoryPage } from './pages/HistoryPage';
import { HomePage } from './pages/HomePage';
import { RoutineAddExercisePage } from './pages/RoutineAddExercisePage';
import { RoutineEditorPage } from './pages/RoutineEditorPage';
import { RoutinesPage } from './pages/RoutinesPage';
import { StartPage } from './pages/StartPage';
import {
  ReplaceHistoryExercisePage,
  ReplaceRoutineExercisePage,
  ReplaceWorkoutExercisePage,
} from './pages/ReplaceExercisePage';
import { RootLayout, type RouteHandle } from './pages/RootLayout';
import { WorkoutDetailPage } from './pages/WorkoutDetailPage';
import { WorkoutPage } from './pages/WorkoutPage';

/** Screens off the training path are split into their own chunks (Recharts, Zod). */
const withTabs: RouteHandle = { tabs: true };

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    errorElement: <ErrorPage />,
    // Shown for an instant when the app opens straight on a lazy screen.
    hydrateFallbackElement: (
      <p className="p-6 pt-[calc(1.5rem+env(safe-area-inset-top))] text-slate-400">
        {strings.common.loading}
      </p>
    ),
    children: [
      { path: '/', element: <HomePage />, handle: withTabs },
      { path: '/start', element: <StartPage /> },
      { path: '/workout', element: <WorkoutPage /> },
      { path: '/workout/add', element: <AddExercisePage /> },
      { path: '/workout/replace/:exerciseId', element: <ReplaceWorkoutExercisePage /> },
      { path: '/history', element: <HistoryPage />, handle: withTabs },
      { path: '/history/:workoutId', element: <WorkoutDetailPage /> },
      { path: '/history/:workoutId/add', element: <HistoryAddExercisePage /> },
      {
        path: '/history/:workoutId/replace/:exerciseId',
        element: <ReplaceHistoryExercisePage />,
      },
      {
        path: '/progress',
        lazy: async () => ({ Component: (await import('./pages/ProgressPage')).ProgressPage }),
        handle: withTabs,
      },
      {
        path: '/progress/:exerciseId',
        lazy: async () => ({
          Component: (await import('./pages/ExerciseProgressPage')).ExerciseProgressPage,
        }),
      },
      {
        path: '/settings',
        lazy: async () => ({ Component: (await import('./pages/SettingsPage')).SettingsPage }),
      },
      { path: '/routines', element: <RoutinesPage />, handle: withTabs },
      { path: '/routines/:routineId', element: <RoutineEditorPage /> },
      { path: '/routines/:routineId/add', element: <RoutineAddExercisePage /> },
      {
        path: '/routines/:routineId/replace/:exerciseId',
        element: <ReplaceRoutineExercisePage />,
      },
    ],
  },
];
