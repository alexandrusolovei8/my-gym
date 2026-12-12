import { screen, waitFor, within } from '@testing-library/react';
import { db } from '@/db';
import { workoutActions } from '@/features/workout/workoutActions';
import { useRestTimerStore } from '@/features/workout/restTimerStore';
import { renderApp, resetAppDatabase } from './renderApp';

describe('active workout flow', () => {
  beforeEach(async () => {
    await resetAppDatabase();
    useRestTimerStore.setState({ endsAt: null });
  });

  it('starts a workout, logs sets, survives a remount and finishes', async () => {
    const { user, unmount } = renderApp('/');

    await user.click(await screen.findByRole('button', { name: /Empezar entrenamiento/ }));
    expect(await screen.findByText('Añade tu primer ejercicio para empezar.')).toBeInTheDocument();

    // Add an exercise through the search screen.
    await user.click(screen.getByRole('link', { name: /Añadir ejercicio/ }));
    await user.type(await screen.findByRole('searchbox', { name: 'Buscar ejercicio' }), 'banca');
    await user.click(
      await screen.findByRole('button', { name: /^Press de banca\s*Pecho · Barra$/ }),
    );

    const card = await screen.findByRole('region', { name: 'Press de banca' });
    expect(await within(card).findByText('Primera vez con este ejercicio')).toBeInTheDocument();

    // Weight with the stepper, reps by typing.
    const weight = within(card).getByRole('textbox', { name: 'Peso de la serie 1 en kg' });
    await user.click(
      within(card).getByRole('button', { name: 'Sumar a peso de la serie 1 en kg' }),
    );
    await user.click(
      within(card).getByRole('button', { name: 'Sumar a peso de la serie 1 en kg' }),
    );
    await waitFor(() => {
      expect(weight).toHaveValue('5');
    });
    const reps = within(card).getByRole('textbox', { name: 'Repeticiones de la serie 1' });
    await user.click(reps);
    await user.keyboard('8{Enter}');
    await waitFor(() => {
      expect(reps).toHaveValue('8');
    });

    // Completing a set starts the rest timer.
    await user.click(within(card).getByRole('button', { name: 'Marcar la serie 1 como hecha' }));
    expect(await screen.findByRole('timer')).toBeInTheDocument();

    // The next set is prefilled from the previous one.
    await user.click(within(card).getByRole('button', { name: /Añadir serie/ }));
    const weight2 = await within(card).findByRole('textbox', { name: 'Peso de la serie 2 en kg' });
    expect(weight2).toHaveValue('5');

    // Everything is in IndexedDB: a fresh mount shows the same workout.
    unmount();
    const second = renderApp('/workout');
    const cardAgain = await screen.findByRole('region', { name: 'Press de banca' });
    await waitFor(() => {
      expect(within(cardAgain).getAllByRole('listitem')).toHaveLength(2);
    });

    // Finish, discarding the set that was not completed.
    await second.user.click(screen.getByRole('button', { name: 'Terminar' }));
    const dialog = await screen.findByRole('dialog', { name: 'Terminar entrenamiento' });
    expect(within(dialog).getByText('Tienes 1 serie sin completar.')).toBeInTheDocument();
    expect(within(dialog).getByText('40 kg')).toBeInTheDocument();
    await second.user.click(
      within(dialog).getByRole('button', { name: 'Borrar las no completadas y terminar' }),
    );

    expect(
      await screen.findByRole('button', { name: /Empezar entrenamiento/ }),
    ).toBeInTheDocument();
    expect(useRestTimerStore.getState().endsAt).toBeNull();
    second.unmount();

    // A new workout shows and reuses what was done last time.
    const third = renderApp('/');
    await third.user.click(await screen.findByRole('button', { name: /Empezar entrenamiento/ }));
    await third.user.click(await screen.findByRole('link', { name: /Añadir ejercicio/ }));
    await third.user.type(await screen.findByRole('searchbox'), 'press de banca');
    await third.user.click(
      await screen.findByRole('button', { name: /^Press de banca\s*Pecho · Barra$/ }),
    );

    const newCard = await screen.findByRole('region', { name: 'Press de banca' });
    expect(await within(newCard).findByText('5×8')).toBeInTheDocument();
    expect(within(newCard).getByRole('textbox', { name: 'Peso de la serie 1 en kg' })).toHaveValue(
      '5',
    );
  });

  it('offers to discard a workout with no completed sets', async () => {
    const { user } = renderApp('/');
    await user.click(await screen.findByRole('button', { name: /Empezar entrenamiento/ }));
    await user.click(await screen.findByRole('button', { name: 'Terminar' }));

    const dialog = await screen.findByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: 'Descartar entrenamiento' }));

    expect(
      await screen.findByRole('button', { name: /Empezar entrenamiento/ }),
    ).toBeInTheDocument();
  });

  it('creates a custom exercise from the search when nothing matches', async () => {
    const { user } = renderApp('/');
    await user.click(await screen.findByRole('button', { name: /Empezar entrenamiento/ }));
    await user.click(await screen.findByRole('link', { name: /Añadir ejercicio/ }));
    await user.type(await screen.findByRole('searchbox'), 'Press Landmine');

    // Filtering by a group first pre-selects it as the new exercise's category.
    await user.click(screen.getByRole('button', { name: 'Hombros' }));
    await user.click(await screen.findByRole('button', { name: /Crear «Press Landmine»/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Nuevo ejercicio' });
    expect(within(sheet).getByRole('textbox', { name: 'Nombre' })).toHaveValue('Press Landmine');
    const category = within(sheet).getByRole('combobox', { name: 'Categoría' });
    expect(category).toHaveValue('shoulders');
    await user.selectOptions(category, 'Pecho');
    await user.click(within(sheet).getByRole('button', { name: 'Segundos' }));
    await user.click(within(sheet).getByRole('button', { name: 'Crear y añadir' }));

    const card = await screen.findByRole('region', { name: 'Press Landmine' });
    expect(within(card).getByText('seg')).toBeInTheDocument();
    const created = await db.exercises.where('name').equals('Press Landmine').first();
    expect(created).toMatchObject({ muscleGroup: 'chest', measure: 'time', isCustom: true });
  });

  it('creates a new exercise from the picker without searching first', async () => {
    const workout = await workoutActions.startWorkout();
    const { user } = renderApp('/workout/add');

    await user.click(await screen.findByRole('button', { name: /Crear ejercicio nuevo/ }));
    const sheet = await screen.findByRole('dialog', { name: 'Nuevo ejercicio' });
    const name = within(sheet).getByRole('textbox', { name: 'Nombre' });
    const submit = within(sheet).getByRole('button', { name: 'Crear y añadir' });
    expect(name).toHaveValue('');
    expect(submit).toBeDisabled();

    // An existing name (any case/accents) is flagged instead of duplicated.
    await user.type(name, 'press de banca');
    expect(await within(sheet).findByRole('alert')).toHaveTextContent('Press de banca');
    expect(submit).toBeDisabled();

    await user.clear(name);
    await user.type(name, 'Remo Meadows');
    await user.click(submit);

    expect(await screen.findByRole('region', { name: 'Remo Meadows' })).toBeInTheDocument();
    const sets = await db.sets.where('workoutId').equals(workout.id).toArray();
    const created = await db.exercises.where('name').equals('Remo Meadows').first();
    expect(created).toMatchObject({ isCustom: true });
    expect(sets.some((set) => set.exerciseId === created?.id)).toBe(true);
  });

  it('changes an exercise category from its options menu', async () => {
    const workout = await workoutActions.startWorkout();
    await workoutActions.addExercise(workout.id, 'seed-press-de-banca');
    const { user } = renderApp('/workout');

    const bench = await screen.findByRole('region', { name: 'Press de banca' });
    await user.click(within(bench).getByRole('button', { name: 'Opciones de Press de banca' }));
    const sheet = await screen.findByRole('dialog', { name: 'Press de banca' });
    await user.selectOptions(within(sheet).getByRole('combobox', { name: 'Categoría' }), 'Espalda');

    await waitFor(async () => {
      expect((await db.exercises.get('seed-press-de-banca'))?.muscleGroup).toBe('back');
    });
  });
});

describe('app shortcut', () => {
  beforeEach(async () => {
    await resetAppDatabase();
  });

  it('/start opens a new workout', async () => {
    renderApp('/start');
    expect(await screen.findByText('Añade tu primer ejercicio para empezar.')).toBeInTheDocument();
  });
});
