import { screen, waitFor, within } from '@testing-library/react';
import { useToastStore } from '@/components/toastStore';
import { useRestTimerStore } from '@/features/workout/restTimerStore';
import { renderApp, resetAppDatabase } from './renderApp';

describe('routines and history flow', () => {
  beforeEach(async () => {
    await resetAppDatabase();
    useRestTimerStore.setState({ endsAt: null });
    useToastStore.setState({ toast: null });
  });

  it('creates a routine, trains with it, edits it in history, saves it as a routine and deletes it with undo', async () => {
    const { user } = renderApp('/routines');
    const tabs = await screen.findByRole('navigation', { name: 'Navegación principal' });
    expect(within(tabs).getByRole('link', { name: 'Rutinas' })).toHaveAttribute(
      'aria-current',
      'page',
    );

    // Create a routine with two exercises.
    await user.click(await screen.findByRole('button', { name: /Nueva rutina/ }));
    const name = await screen.findByRole('textbox', { name: 'Nombre de la rutina' });
    await user.clear(name);
    await user.type(name, 'Torso A{Enter}');

    for (const [query, exercise] of [
      ['banca', /^Press de banca\s*Pecho · Barra$/],
      ['remo con barra', /^Remo con barra\s*Espalda · Barra$/],
    ] as const) {
      await user.click(screen.getByRole('link', { name: /Añadir ejercicio/ }));
      await user.type(await screen.findByRole('searchbox'), query);
      await user.click(await screen.findByRole('button', { name: exercise }));
      await screen.findByRole('textbox', { name: 'Nombre de la rutina' });
    }

    // Reorder and set targets.
    await user.click(await screen.findByRole('button', { name: 'Subir Remo con barra' }));
    await user.click(
      screen.getByRole('button', { name: 'Restar a series objetivo de press de banca' }),
    );
    const reps = screen.getByRole('textbox', { name: 'Repeticiones objetivo de Press de banca' });
    await user.type(reps, '8-12{Enter}');

    const rows = await screen.findAllByRole('listitem');
    await waitFor(() => {
      expect(rows.map((row) => within(row).getByRole('heading').textContent)).toEqual([
        'Remo con barra',
        'Press de banca',
      ]);
    });

    // Start a workout from the routine: target sets and the target hint are there.
    await user.click(screen.getByRole('button', { name: /Empezar entrenamiento/ }));
    const bench = await screen.findByRole('region', { name: 'Press de banca' });
    expect(await within(bench).findByText('Objetivo: 2 × 8-12')).toBeInTheDocument();
    await waitFor(() => {
      expect(within(bench).getAllByRole('listitem')).toHaveLength(2);
    });
    const row = await screen.findByRole('region', { name: 'Remo con barra' });
    expect(within(row).getAllByRole('listitem')).toHaveLength(3);

    await user.click(
      await within(bench).findByRole('button', { name: 'Marcar la serie 1 como hecha' }),
    );
    await within(bench).findByRole('button', { name: 'Desmarcar la serie 1' });
    await user.click(screen.getByRole('button', { name: 'Terminar' }));
    const dialog = await screen.findByRole('dialog');
    await user.click(
      within(dialog).getByRole('button', { name: 'Borrar las no completadas y terminar' }),
    );

    // History shows the workout; open it and edit a set.
    await user.click(await screen.findByRole('link', { name: 'Historial' }));
    const entry = await screen.findByRole('link', { name: /1 serie/ });
    expect(entry).toHaveTextContent('Press de banca');
    await user.click(entry);

    const detailBench = await screen.findByRole('region', { name: 'Press de banca' });
    await user.click(
      within(detailBench).getByRole('button', { name: 'Sumar a repeticiones de la serie 1' }),
    );
    await waitFor(() => {
      expect(
        within(detailBench).getByRole('textbox', { name: 'Repeticiones de la serie 1' }),
      ).toHaveValue('9');
    });
    // Editing a past workout never starts the rest timer.
    await user.click(within(detailBench).getByRole('button', { name: 'Desmarcar la serie 1' }));
    await user.click(
      await within(detailBench).findByRole('button', { name: 'Marcar la serie 1 como hecha' }),
    );
    await within(detailBench).findByRole('button', { name: 'Desmarcar la serie 1' });
    expect(useRestTimerStore.getState().endsAt).toBeNull();

    // Save it as a routine: opens the editor of the new routine.
    await user.click(screen.getByRole('button', { name: 'Guardar como rutina' }));
    const newName = await screen.findByRole('textbox', { name: 'Nombre de la rutina' });
    expect((newName as HTMLInputElement).value).toMatch(/^Rutina del /);

    // Back to the workout and delete it, then undo.
    await user.click(screen.getByRole('link', { name: 'Volver' }));
    await user.click(await screen.findByRole('link', { name: 'Historial' }));
    await user.click(await screen.findByRole('link', { name: /1 serie/ }));
    await user.click(await screen.findByRole('button', { name: 'Borrar entrenamiento' }));
    await user.click(
      within(await screen.findByRole('dialog')).getByRole('button', {
        name: 'Borrar entrenamiento',
      }),
    );

    expect(
      await screen.findByText('Aún no hay entrenamientos. Empieza uno desde Inicio.'),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Deshacer' }));
    expect(await screen.findByRole('link', { name: /1 serie/ })).toBeInTheDocument();
  });

  it('starts a routine from Home', async () => {
    const { user } = renderApp('/routines');
    await user.click(await screen.findByRole('button', { name: /Nueva rutina/ }));
    await user.click(await screen.findByRole('link', { name: /Añadir ejercicio/ }));
    await user.type(await screen.findByRole('searchbox'), 'sentadilla');
    await user.click(
      await screen.findByRole('button', { name: /^Sentadilla\s*Cuádriceps · Barra$/ }),
    );
    await screen.findByRole('textbox', { name: 'Nombre de la rutina' });

    await user.click(screen.getByRole('link', { name: 'Volver' }));
    await user.click(await screen.findByRole('link', { name: 'Inicio' }));
    await user.click(await screen.findByRole('button', { name: 'Empezar Nueva rutina' }));

    expect(await screen.findByRole('region', { name: 'Sentadilla' })).toBeInTheDocument();
    expect(
      screen.queryByRole('navigation', { name: 'Navegación principal' }),
    ).not.toBeInTheDocument();
  });
});
