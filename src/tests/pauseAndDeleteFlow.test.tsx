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

describe('deleting a set', () => {
  beforeEach(async () => {
    await resetAppDatabase();
    useRestTimerStore.setState({ endsAt: null });
    useToastStore.setState({ toast: null });
  });

  it('deletes a set from its menu and can undo it', async () => {
    const workout = await workoutActions.startWorkout();
    await workoutActions.addExercise(workout.id, 'seed-press-de-banca');
    await workoutActions.addSet(workout.id, 'seed-press-de-banca');
    const { user } = renderApp('/workout');

    const bench = await screen.findByRole('region', { name: 'Press de banca' });
    await waitFor(() => {
      expect(within(bench).getAllByRole('listitem')).toHaveLength(2);
    });
    await user.click(within(bench).getByRole('button', { name: 'Opciones de la serie 2' }));
    await user.click(await screen.findByRole('button', { name: 'Borrar serie' }));

    await waitFor(() => {
      expect(within(bench).getAllByRole('listitem')).toHaveLength(1);
    });
    const toast = await screen.findByRole('status');
    expect(toast).toHaveTextContent('Serie 2 borrada');
    await user.click(within(toast).getByRole('button', { name: 'Deshacer' }));
    await waitFor(() => {
      expect(within(bench).getAllByRole('listitem')).toHaveLength(2);
    });
  });

  it('removes the last set with the "Quitar serie" button', async () => {
    const workout = await workoutActions.startWorkout();
    await workoutActions.addExercise(workout.id, 'seed-press-de-banca');
    await workoutActions.addSet(workout.id, 'seed-press-de-banca');
    const { user } = renderApp('/workout');

    const bench = await screen.findByRole('region', { name: 'Press de banca' });
    await waitFor(() => {
      expect(within(bench).getAllByRole('listitem')).toHaveLength(2);
    });
    await user.click(within(bench).getByRole('button', { name: 'Quitar serie (la última)' }));
    await waitFor(() => {
      expect(within(bench).getAllByRole('listitem')).toHaveLength(1);
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Serie 2 borrada');

    // The last set stays: removing the exercise itself lives in its ⋯ menu.
    expect(within(bench).getByRole('button', { name: 'Quitar serie (la última)' })).toBeDisabled();
  });
});
