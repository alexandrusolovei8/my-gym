import { screen } from '@testing-library/react';
import { useToastStore } from '@/components/toastStore';
import { db } from '@/db';
import { useRestTimerStore } from '@/features/workout/restTimerStore';
import { renderApp, resetAppDatabase } from './renderApp';

describe('demo mode', () => {
  beforeEach(async () => {
    await resetAppDatabase();
    useRestTimerStore.setState({ endsAt: null });
    useToastStore.setState({ toast: null });
  });

  it('loads sample data from Home, shows progress, and removes it from Settings', async () => {
    const { user, router } = renderApp('/');
    await user.click(await screen.findByRole('button', { name: 'Probar con datos de ejemplo' }));

    expect(await screen.findByText(/semanas seguidas/)).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/progress');
    expect(await db.workouts.count()).toBeGreaterThan(35);

    await router.navigate('/settings');
    await user.click(await screen.findByRole('button', { name: 'Borrar datos de ejemplo' }));
    await screen.findByText('Datos de ejemplo borrados');
    expect(await screen.findByRole('button', { name: 'Cargar datos de ejemplo' })).toBeVisible();
    expect(await db.workouts.count()).toBe(0);

    // Home offers the demo again once there is nothing.
    await router.navigate('/');
    expect(
      await screen.findByRole('button', { name: 'Probar con datos de ejemplo' }),
    ).toBeInTheDocument();
  });
});
