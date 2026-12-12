import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { useToastStore } from '@/components/toastStore';
import { db } from '@/db';
import { createBackup, serializeBackup } from '@/db/backup/backup';
import { useRestTimerStore } from '@/features/workout/restTimerStore';
import { workoutActions } from '@/features/workout/workoutActions';
import { renderApp, resetAppDatabase } from './renderApp';

const BENCH = 'seed-press-de-banca';

/** Logs a finished bench workout with one completed set. */
async function logBench(weightKg: number, reps: number): Promise<string> {
  const workout = await workoutActions.startWorkout();
  await workoutActions.addExercise(workout.id, BENCH);
  const [set] = await db.sets.where('workoutId').equals(workout.id).toArray();
  if (!set) throw new Error('expected a set');
  await workoutActions.updateSet(set.id, { weightKg, reps, completed: true });
  await workoutActions.finishWorkout(workout.id, { discardIncomplete: true });
  return workout.id;
}

describe('progress and settings flow', () => {
  beforeEach(async () => {
    await resetAppDatabase();
    useRestTimerStore.setState({ endsAt: null });
    useToastStore.setState({ toast: null });
  });

  it('shows an empty state before the first workout', async () => {
    renderApp('/progress');
    expect(
      await screen.findByText('Cuando termines tu primer entrenamiento verás aquí tu evolución.'),
    ).toBeInTheDocument();
  });

  it('shows streak, records and per-exercise progress', async () => {
    await logBench(60, 8);
    await logBench(70, 8);
    const { user } = renderApp('/progress');

    expect(await screen.findByText('1 semana seguidas')).toBeInTheDocument();
    const records = screen.getByRole('region', { name: 'Últimos récords' });
    expect(within(records).getAllByText('Press de banca').length).toBeGreaterThan(0);
    expect(within(records).getByText('70 kg')).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /Press de banca\s*2 sesiones/ }));
    expect(await screen.findByRole('heading', { name: 'Press de banca' })).toBeInTheDocument();
    const metric = screen.getByRole('group', { name: 'Métrica' });
    await user.click(within(metric).getByRole('button', { name: 'Peso máx.' }));
    expect(within(metric).getByRole('button', { name: 'Peso máx.' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    // The accessible table mirrors the chart.
    const table = await screen.findByRole('table');
    expect(within(table).getAllByRole('row')).toHaveLength(3);
  });

  it('marks a live personal record with a trophy while training', async () => {
    await logBench(60, 8);
    const workout = await workoutActions.startWorkout();
    await workoutActions.addExercise(workout.id, BENCH);
    const [set] = await db.sets.where('workoutId').equals(workout.id).toArray();
    if (!set) throw new Error('expected a set');
    await workoutActions.updateSet(set.id, { weightKg: 65, reps: 8, completed: true });

    renderApp('/workout');
    const bench = await screen.findByRole('region', { name: 'Press de banca' });
    expect(
      await within(bench).findByRole('button', { name: /Récord personal: peso máximo/ }),
    ).toBeInTheDocument();
  });

  it('exports a backup and imports it after confirmation', async () => {
    await logBench(60, 8);
    const backupText = serializeBackup(await createBackup(db));
    const createObjectURL = vi.fn(() => 'blob:gymlog');
    const revokeObjectURL = vi.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    const click = vi
      .spyOn(HTMLAnchorElement.prototype, 'click')
      .mockImplementation(() => undefined);

    const { user } = renderApp('/settings');
    await user.click(
      await screen.findByRole('button', { name: 'Exportar copia de seguridad (JSON)' }),
    );
    await screen.findByText('Copia descargada');
    expect(createObjectURL).toHaveBeenCalledOnce();
    expect(click).toHaveBeenCalledOnce();
    click.mockRestore();

    // Start from an empty database and import the file.
    await resetAppDatabase();
    const input = screen.getByLabelText<HTMLInputElement>('Importar copia de seguridad', {
      selector: 'input',
    });
    fireEvent.change(input, {
      target: { files: [new File([backupText], 'copia.json', { type: 'application/json' })] },
    });
    const dialog = await screen.findByRole('dialog', { name: '¿Importar esta copia?' });
    expect(within(dialog).getByText(/1 entrenamiento, 1 serie/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Importar' }));
    await screen.findByText(/Importado: 2 nuevos/);
    await waitFor(async () => {
      expect(await db.workouts.count()).toBe(1);
    });
  });

  it('rejects a file that is not a GymLog backup', async () => {
    renderApp('/settings');
    const input = await screen.findByLabelText<HTMLInputElement>('Importar copia de seguridad', {
      selector: 'input',
    });
    fireEvent.change(input, {
      target: { files: [new File(['{"hola":1}'], 'otro.json', { type: 'application/json' })] },
    });
    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Este archivo no es una copia de seguridad de GymLog.');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows the running build (commit and date) in Ajustes', async () => {
    renderApp('/settings');
    expect(await screen.findByText(/^Versión [0-9a-f]{7}|^Versión dev/)).toBeInTheDocument();
  });
});
