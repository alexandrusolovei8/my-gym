import { screen, waitFor, within } from '@testing-library/react';
import { useToastStore } from '@/components/toastStore';
import { db } from '@/db';
import { useRestTimerStore } from '@/features/workout/restTimerStore';
import { workoutActions } from '@/features/workout/workoutActions';
import { renderApp, resetAppDatabase } from './renderApp';

describe('pausing a workout', () => {
  beforeEach(async () => {
    await resetAppDatabase();
    useRestTimerStore.setState({ endsAt: null });
    useToastStore.setState({ toast: null });
  });

  it('pauses (stopping the rest timer), shows it on Home, and resumes', async () => {
    await workoutActions.startWorkout();
    useRestTimerStore.getState().start(90);
    const { user, router } = renderApp('/workout');

    await user.click(await screen.findByRole('button', { name: 'Pausar entrenamiento' }));
    const banner = await screen.findByRole('region', { name: 'Entrenamiento en pausa' });
    expect(useRestTimerStore.getState().endsAt).toBeNull();
    const [workout] = await db.workouts.toArray();
    expect(workout?.pausedAt).toBeDefined();

    await router.navigate('/');
    expect(
      await screen.findByRole('button', { name: /Continuar entrenamiento\s*En pausa/ }),
    ).toBeInTheDocument();

    await router.navigate('/workout');
    await user.click(
      within(await screen.findByRole('region', { name: 'Entrenamiento en pausa' })).getByRole(
        'button',
        { name: /Reanudar/ },
      ),
    );
    await waitFor(() => {
      expect(screen.queryByRole('region', { name: 'Entrenamiento en pausa' })).toBeNull();
    });
    expect(banner).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pausar entrenamiento' })).toBeInTheDocument();
  });
});
