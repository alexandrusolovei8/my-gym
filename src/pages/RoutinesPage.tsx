import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { TrashIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { DeleteRoutineSheet } from '@/features/routines/DeleteRoutineSheet';
import { useRoutines } from '@/features/routines/hooks';
import { routineActions } from '@/features/routines/routineActions';
import { useDeleteRoutine } from '@/features/routines/useDeleteRoutine';
import { useStartRoutine } from '@/features/routines/useStartRoutine';
import { strings } from '@/lib/strings';

export function RoutinesPage() {
  const navigate = useNavigate();
  const routines = useRoutines();
  const startRoutine = useStartRoutine();
  const deletion = useDeleteRoutine();

  const create = async () => {
    const routine = await routineActions.createRoutine(strings.routines.defaultName);
    await navigate(`/routines/${routine.id}`);
  };

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-40">
      <PageHeader title={strings.routines.title} />
      <main className="flex flex-col gap-2 p-3">
        {routines === undefined && <p className="text-slate-400">{strings.common.loading}</p>}
        {routines?.length === 0 && (
          <p className="py-6 text-center text-slate-400">{strings.routines.empty}</p>
        )}
        <ul className="flex flex-col gap-2">
          {routines?.map((routine) => (
            <li key={routine.id} className="flex items-center gap-2 rounded-2xl bg-slate-900 p-2">
              <Link
                to={`/routines/${routine.id}`}
                className="min-w-0 flex-1 rounded-xl p-2 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
              >
                <p className="truncate font-semibold text-slate-100">{routine.name}</p>
                <p className="text-sm text-slate-400">
                  {strings.routines.exerciseCount(routine.items.length)}
                </p>
              </Link>
              <Button
                aria-label={strings.routines.startLabel(routine.name)}
                disabled={routine.items.length === 0}
                onClick={() => void startRoutine(routine.id)}
              >
                ▶ {strings.routines.start}
              </Button>
              <button
                type="button"
                aria-label={strings.routines.deleteLabel(routine.name)}
                className="flex size-11 shrink-0 items-center justify-center rounded-lg text-rose-400 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
                onClick={() => {
                  deletion.request(routine);
                }}
              >
                <TrashIcon />
              </button>
            </li>
          ))}
        </ul>
        <Button variant="secondary" block className="mt-2" onClick={() => void create()}>
          + {strings.routines.create}
        </Button>
      </main>

      <DeleteRoutineSheet
        routine={deletion.pending}
        onConfirm={() => void deletion.confirm()}
        onClose={deletion.cancel}
      />
    </div>
  );
}
