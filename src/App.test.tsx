import { render, screen } from '@testing-library/react';
import App from './App';
import { initDatabase } from './db';
import { SEED_EXERCISES } from './db/seed/exercises';

describe('App', () => {
  it('renders the app name as the main heading', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1, name: 'GymLog' })).toBeInTheDocument();
  });

  it('shows how many exercises the seeded catalogue has', async () => {
    await initDatabase();
    render(<App />);
    expect(
      await screen.findByText(`${String(SEED_EXERCISES.length)} ejercicios en el catálogo`),
    ).toBeInTheDocument();
  });
});
