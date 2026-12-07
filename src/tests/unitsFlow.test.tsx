import { screen, within } from '@testing-library/react';
import { useToastStore } from '@/components/toastStore';
import { db } from '@/db';
import { usePreferencesStore } from '@/features/settings/preferencesStore';
import { useRestTimerStore } from '@/features/workout/restTimerStore';
import { workoutActions } from '@/features/workout/workoutActions';
import { renderApp, resetAppDatabase } from './renderApp';

describe('weight unit preference', () => {
  beforeEach(async () => {
    await resetAppDatabase();
    usePreferencesStore.setState({ weightUnit: 'kg' });
    useRestTimerStore.setState({ endsAt: null });
    useToastStore.setState({ toast: null });
  });

  it('switches to pounds in Settings and trains in pounds, storing kg', async () => {
    const workout = await workoutActions.startWorkout();
    await workoutActions.addExercise(workout.id, 'seed-press-de-banca');
    const [set] = await db.sets.where('workoutId').equals(workout.id).toArray();
    if (!set) throw new Error('expected a set');
    await workoutActions.updateSet(set.id, { weightKg: 100 });

    const { user, router } = renderApp('/settings');
    const units = await screen.findByRole('group', { name: 'Unidad de peso' });
    await user.click(within(units).getByRole('button', { name: 'lb' }));
    expect(within(units).getByRole('button', { name: 'lb' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    await router.navigate('/workout');
    const weight = await screen.findByRole('textbox', { name: 'Peso de la serie 1 en lb' });
    expect(weight).toHaveValue('220,5');

    await user.click(screen.getByRole('button', { name: 'Sumar a peso de la serie 1 en lb' }));
    expect(await screen.findByDisplayValue('225,5')).toBeInTheDocument();

    await user.clear(weight);
    await user.type(weight, '225{Enter}');
    expect(await screen.findByDisplayValue('225')).toBeInTheDocument();
    expect((await db.sets.get(set.id))?.weightKg).toBe(102.06);
  });
});
