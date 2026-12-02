import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { db, initDatabase } from '@/db';
import { routes } from '@/routes';

/** Empties the app database and loads the seed again. */
export async function resetAppDatabase(): Promise<void> {
  await Promise.all(db.tables.map((table) => table.clear()));
  await initDatabase();
}

/** Renders the whole app (real routes, real IndexedDB via fake-indexeddb) at a path. */
export function renderApp(path = '/') {
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  const user = userEvent.setup();
  return { user, router, ...render(<RouterProvider router={router} />) };
}
