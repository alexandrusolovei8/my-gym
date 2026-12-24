import { screen, waitFor, within } from '@testing-library/react';
import { useToastStore } from '@/components/toastStore';
import { db } from '@/db';
import { usePreferencesStore } from '@/features/settings/preferencesStore';
import { useRestTimerStore } from '@/features/workout/restTimerStore';
import { workoutActions } from '@/features/workout/workoutActions';
import { renderApp, resetAppDatabase } from './renderApp';

const BENCH = 'seed-press-de-banca';

/** A live workout with `count` bench sets of 80 kg × 8. */
async function benchWorkout(count: number) {
  const workout = await workoutActions.startWorkout();
  await workoutActions.addExercise(workout.id, BENCH);
  for (let i = 1; i < count; i++) await workoutActions.addSet(workout.id, BENCH);
  const [first] = await liveSets();
  if (!first) throw new Error('expected a set');
  await workoutActions.updateSet(first.id, { weightKg: 80, reps: 8 });
  return workout;
}

async function liveSets() {
  const sets = await db.sets.filter((set) => set.deletedAt === undefined).toArray();
  return sets.sort((a, b) => a.order - b.order);
}

describe('on the gym floor', () => {
  beforeEach(async () => {
    await resetAppDatabase();
    usePreferencesStore.setState({ weightUnit: 'kg', restSeconds: 90 });
    useRestTimerStore.setState({ endsAt: null, finished: null });
    useToastStore.setState({ toast: null });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('undoes removing a whole exercise, sets included', async () => {
    await benchWorkout(2);
    const { user } = renderApp('/workout');

    await user.click(await screen.findByRole('button', { name: 'Opciones de Press de banca' }));
    await user.click(screen.getByRole('button', { name: 'Quitar ejercicio' }));
    expect(await screen.findByText('Press de banca quitado')).toBeInTheDocument();
    await waitFor(async () => {
      expect(await liveSets()).toHaveLength(0);
    });

    await user.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(await screen.findByRole('region', { name: 'Press de banca' })).toBeInTheDocument();
    const restored = await liveSets();
    expect(restored).toHaveLength(2);
    expect(restored[0]).toMatchObject({ weightKg: 80, reps: 8 });
  });

  it('marks a set as warm-up with an RPE and shows it on the row', async () => {
    await benchWorkout(1);
    const { user } = renderApp('/workout');

    await user.click(await screen.findByRole('button', { name: 'Opciones de la serie 1' }));
    const sheet = screen.getByRole('dialog');
    await user.click(within(sheet).getByRole('button', { name: 'Calentamiento' }));
    await user.click(within(sheet).getByRole('button', { name: 'RPE 8' }));
    // The last "Cerrar" is the sheet's own button (the first is its backdrop).
    const [, close] = screen.getAllByRole('button', { name: 'Cerrar' });
    if (!close) throw new Error('expected the close button');
    await user.click(close);

    const row = await screen.findByRole('button', {
      name: /Opciones de la serie 1 \(calentamiento, RPE 8\)/i,
    });
    expect(row).toHaveTextContent('W');
    expect((await liveSets())[0]).toMatchObject({ type: 'warmup', rpe: 8 });
  });

  it('copies a weight to the remaining sets, with undo', async () => {
    await benchWorkout(3);
    const before = (await liveSets()).map((set) => set.weightKg);
    const { user } = renderApp('/workout');

    await user.click(await screen.findByRole('button', { name: 'Opciones de la serie 1' }));
    await user.click(screen.getByRole('button', { name: 'Aplicar peso al resto de series' }));
    expect(await screen.findByText('Peso aplicado a 2 series')).toBeInTheDocument();
    expect((await liveSets()).map((set) => set.weightKg)).toEqual([80, 80, 80]);

    await user.click(screen.getByRole('button', { name: 'Deshacer' }));
    await waitFor(async () => {
      expect((await liveSets()).map((set) => set.weightKg)).toEqual(before);
    });
  });

  it('uses the rest of the exercise over the default one', async () => {
    usePreferencesStore.setState({ restSeconds: 150 });
    await benchWorkout(2);
    const { user } = renderApp('/workout');

    await user.click(await screen.findByRole('button', { name: 'Marcar la serie 1 como hecha' }));
    expect(useRestTimerStore.getState().durationSeconds).toBe(150);
    useRestTimerStore.getState().stop();

    await user.click(screen.getByRole('button', { name: 'Opciones de Press de banca' }));
    await user.selectOptions(screen.getByLabelText('Descanso tras cada serie'), '0');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await waitFor(async () => {
      expect((await db.exercises.get(BENCH))?.restSeconds).toBe(0);
    });

    await user.click(screen.getByRole('button', { name: 'Marcar la serie 2 como hecha' }));
    expect(useRestTimerStore.getState().endsAt).toBeNull();
  });

  it('opens the exercise history from its title and comes back', async () => {
    await benchWorkout(1);
    const { user, router } = renderApp('/workout');

    await user.click(await screen.findByRole('link', { name: 'Press de banca' }));
    await screen.findByRole('heading', { level: 1, name: 'Press de banca' });
    expect(router.state.location.pathname).toBe(`/progress/${BENCH}`);

    await user.click(screen.getByRole('link', { name: 'Volver' }));
    await screen.findByRole('button', { name: 'Pausar entrenamiento' });
    expect(router.state.location.pathname).toBe('/workout');
  });

  it('saves session notes and bodyweight', async () => {
    const workout = await benchWorkout(1);
    const { user } = renderApp('/workout');

    await user.type(await screen.findByLabelText('Notas de la sesión'), 'Hombro bien');
    await user.type(screen.getByLabelText('Peso corporal (kg)'), '78,4');
    await user.tab();

    await waitFor(async () => {
      expect(await db.workouts.get(workout.id)).toMatchObject({
        notes: 'Hombro bien',
        bodyweightKg: 78.4,
      });
    });
  });

  it('says so when a write fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const workout = await workoutActions.startWorkout();
    await workoutActions.addExercise(workout.id, BENCH);
    vi.spyOn(workoutActions, 'addSet').mockRejectedValueOnce(new Error('QuotaExceededError'));
    const { user } = renderApp('/workout');

    await user.click(await screen.findByRole('button', { name: '+ Añadir serie' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo guardar');
  });
});
