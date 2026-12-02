import type { RouteObject } from 'react-router-dom';
import { AddExercisePage } from './pages/AddExercisePage';
import { HomePage } from './pages/HomePage';
import { RootLayout } from './pages/RootLayout';
import { WorkoutPage } from './pages/WorkoutPage';

export const routes: RouteObject[] = [
  {
    element: <RootLayout />,
    children: [
      { path: '/', element: <HomePage /> },
      { path: '/workout', element: <WorkoutPage /> },
      { path: '/workout/add', element: <AddExercisePage /> },
    ],
  },
];
