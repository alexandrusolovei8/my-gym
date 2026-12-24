import { screen, waitFor, within } from '@testing-library/react';
import { useToastStore } from '@/components/toastStore';
import { db } from '@/db';
import { routineActions } from '@/features/routines/routineActions';
import { usePreferencesStore } from '@/features/settings/preferencesStore';
import { useRestTimerStore } from '@/features/workout/restTimerStore';
import { workoutActions } from '@/features/workout/workoutActions';
import { renderApp, resetAppDatabase } from './renderApp';

const BENCH = 'seed-press-de-banca';
const SQUAT = 'seed-sentadilla';

async function routine(name: string, exerciseId: string) {
  const created = await routineActions.createRoutine(name);
  await routineActions.addExercise(created.id, exerciseId);
  return created;
}

/** A finished workout of a routine with every set completed at 60 kg × 8. */
async function train(routineId: string) {
  const workout = await workoutActions.startFromRoutine(routineId);
  for (const set of await db.sets.where('workoutId').equals(workout.id).toArray()) {
    await workoutActions.updateSet(set.id, { weightKg: 60, reps: 8, completed: true });
  }
  await workoutActions.finishWorkout(workout.id, { discardIncomplete: false });
  return workout;
}

const demoButton = { name: 'Probar con datos de ejemplo' };

beforeEach(async () => {
  await resetAppDatabase();
  usePreferencesStore.setState({ weightUnit: 'kg' });
  useRestTimerStore.setState({ endsAt: null, finished: null });
  useToastStore.setState({ toast: null });
});

describe('home dashboard', () => {
  it('shows the week, the last session and the routine that is up next', async () => {
    const torso = await routine('Torso', BENCH);
    await routine('Pierna', SQUAT);
    await train(torso.id);
    const { user, router } = renderApp('/');

    const next = await screen.findByRole('region', { name: 'Siguiente rutina' });
    expect(within(next).getByText('Pierna')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Última sesión/ })).toHaveTextContent('Press de banca');
    expect(screen.getByText('Racha')).toBeInTheDocument();
    expect(screen.getByText('Esta semana')).toBeInTheDocument();
    expect(screen.queryByRole('button', demoButton)).toBeNull();

    await user.click(within(next).getByRole('button', { name: 'Empezar Pierna' }));
    await screen.findByRole('heading', { level: 1, name: 'Pierna' });
    expect(router.state.location.pathname).toBe('/workout');
  });

  it('still offers the demo after a single discarded session', async () => {
    const workout = await workoutActions.startWorkout();
    await workoutActions.discardWorkout(workout.id);
    renderApp('/');

    expect(await screen.findByRole('button', demoButton)).toBeInTheDocument();
  });
});

describe('demo deep link', () => {
  it('loads the demo from ?demo=1 and leaves it with one tap', async () => {
    const { user, router } = renderApp('/?demo=1');

    const exit = await screen.findByRole('button', { name: 'Salir de la demo' });
    expect(await db.workouts.count()).toBeGreaterThan(35);
    await waitFor(() => {
      expect(router.state.location.search).toBe('');
    });

    // The banner follows the visitor around.
    await router.navigate('/history');
    expect(await screen.findByRole('button', { name: 'Salir de la demo' })).toBeInTheDocument();

    await user.click(exit);
    await waitFor(() => {
      expect(screen.queryByRole('button', { name: 'Salir de la demo' })).toBeNull();
    });
    expect(await db.workouts.count()).toBe(0);
  });

  it('never mixes sample data into a real training log', async () => {
    await train((await routine('Torso', BENCH)).id);
    renderApp('/?demo=1');

    expect(await screen.findByText(/la demo no se carga sola/)).toBeInTheDocument();
    expect(await db.workouts.count()).toBe(1);
  });
});

describe('editing afterwards', () => {
  it('changes the date and duration of a past workout', async () => {
    const workout = await train((await routine('Torso', BENCH)).id);
    const { user } = renderApp(`/history/${workout.id}`);

    await user.click(await screen.findByText('Fecha y duración'));
    const date = screen.getByLabelText('Fecha y hora de inicio');
    await user.clear(date);
    await user.type(date, '2026-03-02T18:30');
    const minutes = screen.getByLabelText('Duración (minutos)');
    await user.clear(minutes);
    await user.type(minutes, '55');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Fecha y duración actualizadas')).toBeInTheDocument();
    const startedAt = new Date(2026, 2, 2, 18, 30).getTime();
    expect(await db.workouts.get(workout.id)).toMatchObject({
      startedAt,
      endedAt: startedAt + 55 * 60_000,
    });
  });

  it('undoes removing an exercise from a routine', async () => {
    const torso = await routine('Torso', BENCH);
    await routineActions.addExercise(torso.id, SQUAT);
    const names = async () =>
      (await db.routines.get(torso.id))?.items.map((item) => item.exerciseId);
    const { user } = renderApp(`/routines/${torso.id}`);

    await user.click(await screen.findByRole('button', { name: 'Quitar Press de banca' }));
    expect(await screen.findByText('Press de banca quitado de la rutina')).toBeInTheDocument();
    expect(await names()).toEqual([SQUAT]);

    await user.click(screen.getByRole('button', { name: 'Deshacer' }));
    await waitFor(async () => {
      expect(await names()).toEqual([BENCH, SQUAT]);
    });
  });
});
