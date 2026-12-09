import { screen, waitFor, within } from '@testing-library/react';
import { useToastStore } from '@/components/toastStore';
import { db } from '@/db';
import { useRestTimerStore } from '@/features/workout/restTimerStore';
import { workoutActions } from '@/features/workout/workoutActions';
import { renderApp, resetAppDatabase } from './renderApp';

describe('sets logged in seconds', () => {
  beforeEach(async () => {
    await resetAppDatabase();
    useRestTimerStore.setState({ endsAt: null });
    useToastStore.setState({ toast: null });
  });

  it('logs built-in holds in seconds and leaves them out of the volume', async () => {
    const workout = await workoutActions.startWorkout();
    await workoutActions.addExercise(workout.id, 'seed-sentadilla-isometrica-en-pared');
    const { user } = renderApp('/workout');

    const wallSit = await screen.findByRole('region', { name: 'Sentadilla isométrica en pared' });
    const seconds = await within(wallSit).findByRole('textbox', {
      name: 'Segundos de la serie 1',
    });
    await user.click(
      within(wallSit).getByRole('button', { name: 'Sumar a segundos de la serie 1' }),
    );
    await waitFor(() => {
      expect(seconds).toHaveValue('5');
    });
    await user.clear(seconds);
    await user.type(seconds, '45{Enter}');
    await user.click(within(wallSit).getByRole('button', { name: 'Marcar la serie 1 como hecha' }));

    await user.click(screen.getByRole('button', { name: 'Terminar' }));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('0 kg')).toBeInTheDocument();
  });

  it('switches any exercise between reps and seconds from its menu', async () => {
    const workout = await workoutActions.startWorkout();
    await workoutActions.addExercise(workout.id, 'seed-press-de-banca');
    const { user } = renderApp('/workout');

    const bench = await screen.findByRole('region', { name: 'Press de banca' });
    await within(bench).findByRole('textbox', { name: 'Repeticiones de la serie 1' });
    await user.click(within(bench).getByRole('button', { name: 'Opciones de Press de banca' }));
    await user.click(await screen.findByRole('button', { name: /Registrar por tiempo/ }));

    expect(
      await within(bench).findByRole('textbox', { name: 'Segundos de la serie 1' }),
    ).toBeInTheDocument();
    expect((await db.exercises.get('seed-press-de-banca'))?.measure).toBe('time');

    await user.click(await screen.findByRole('button', { name: /Registrar por repeticiones/ }));
    expect(
      await within(bench).findByRole('textbox', { name: 'Repeticiones de la serie 1' }),
    ).toBeInTheDocument();
  });
});
