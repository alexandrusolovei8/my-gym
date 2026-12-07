import type { RouteObject } from 'react-router-dom';
import { AddExercisePage } from './pages/AddExercisePage';
import { HistoryAddExercisePage } from './pages/HistoryAddExercisePage';
import { HistoryPage } from './pages/HistoryPage';
import { ExerciseProgressPage } from './pages/ExerciseProgressPage';
import { HomePage } from './pages/HomePage';
import { ProgressPage } from './pages/ProgressPage';
import { SettingsPage } from './pages/SettingsPage';
import { RoutineAddExercisePage } from './pages/RoutineAddExercisePage';
import { RoutineEditorPage } from './pages/RoutineEditorPage';
import { RoutinesPage } from './pages/RoutinesPage';
import { StartPage } from './pages/StartPage';
import { RootLayout, type RouteHandle } from './pages/RootLayout';
import { WorkoutDetailPage } from './pages/WorkoutDetailPage';
import { WorkoutPage } from './pages/WorkoutPage';

const withTabs: RouteHandle = { tabs: true };

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      { path: '/', element: <HomePage />, handle: withTabs },
      { path: '/start', element: <StartPage /> },
      { path: '/workout', element: <WorkoutPage /> },
      { path: '/workout/add', element: <AddExercisePage /> },
      { path: '/history', element: <HistoryPage />, handle: withTabs },
      { path: '/history/:workoutId', element: <WorkoutDetailPage /> },
      { path: '/history/:workoutId/add', element: <HistoryAddExercisePage /> },
      { path: '/progress', element: <ProgressPage />, handle: withTabs },
      { path: '/progress/:exerciseId', element: <ExerciseProgressPage /> },
      { path: '/settings', element: <SettingsPage /> },
      { path: '/routines', element: <RoutinesPage />, handle: withTabs },
      { path: '/routines/:routineId', element: <RoutineEditorPage /> },
      { path: '/routines/:routineId/add', element: <RoutineAddExercisePage /> },
    ],
  },
];
