import { screen, waitFor, within } from '@testing-library/react';
import { useToastStore } from '@/components/toastStore';
import { db } from '@/db';
import { routineActions } from '@/features/routines/routineActions';
import { useRestTimerStore } from '@/features/workout/restTimerStore';
import { workoutActions } from '@/features/workout/workoutActions';
import { renderApp, resetAppDatabase } from './renderApp';

const regionNames = () =>
  screen.getAllByRole('region').map((region) => region.getAttribute('aria-label'));

describe('reordering and replacing exercises', () => {
  beforeEach(async () => {
    await resetAppDatabase();
    useRestTimerStore.setState({ endsAt: null });
    useToastStore.setState({ toast: null });
  });

  it('moves an exercise up in the workout and swaps one for another, keeping its sets', async () => {
    const workout = await workoutActions.startWorkout();
    await workoutActions.addExercise(workout.id, 'seed-press-de-banca');
    await workoutActions.addExercise(workout.id, 'seed-remo-en-barra-t');
    const [tbar] = await db.sets.where('exerciseId').equals('seed-remo-en-barra-t').toArray();
    if (!tbar) throw new Error('expected a set');
    await workoutActions.updateSet(tbar.id, { weightKg: 40, reps: 10, completed: true });

    const { user } = renderApp('/workout');
    await screen.findByRole('region', { name: 'Remo en barra T' });
    expect(regionNames()).toEqual(['Press de banca', 'Remo en barra T']);

    // Move the row up from its menu; the menu stays open.
    await user.click(screen.getByRole('button', { name: 'Opciones de Remo en barra T' }));
    const sheet = await screen.findByRole('dialog', { name: 'Remo en barra T' });
    await user.click(within(sheet).getByRole('button', { name: /Subir ejercicio/ }));
    await waitFor(() => {
      expect(regionNames()).toEqual(['Remo en barra T', 'Press de banca']);
    });
    expect(within(sheet).getByRole('button', { name: /Subir ejercicio/ })).toBeDisabled();

    // Swap it for the cable row.
    await user.click(within(sheet).getByRole('button', { name: /Cambiar por otro ejercicio/ }));
    await user.type(await screen.findByRole('searchbox'), 'remo sentado');
    await user.click(await screen.findByRole('button', { name: /^Remo sentado en polea/ }));

    const cable = await screen.findByRole('region', { name: 'Remo sentado en polea' });
    expect(regionNames()).toEqual(['Remo sentado en polea', 'Press de banca']);
    expect(within(cable).getByRole('textbox', { name: 'Peso de la serie 1 en kg' })).toHaveValue(
      '40',
    );
    expect(within(cable).getByRole('button', { name: 'Desmarcar la serie 1' })).toBeInTheDocument();
  });

  it('swaps an exercise in a routine from the editor', async () => {
    const routine = await routineActions.createRoutine('Espalda');
    await routineActions.addExercise(routine.id, 'seed-remo-en-barra-t');
    await routineActions.addExercise(routine.id, 'seed-dominadas');

    const { user } = renderApp(`/routines/${routine.id}`);
    await user.click(
      await screen.findByRole('link', { name: 'Cambiar Remo en barra T por otro ejercicio' }),
    );
    await user.type(await screen.findByRole('searchbox'), 'remo sentado');
    await user.click(await screen.findByRole('button', { name: /^Remo sentado en polea/ }));

    await screen.findByRole('heading', { name: 'Remo sentado en polea' });
    const saved = await db.routines.get(routine.id);
    expect(saved?.items.map((item) => item.exerciseId)).toEqual([
      'seed-remo-sentado-en-polea',
      'seed-dominadas',
    ]);
  });
});
