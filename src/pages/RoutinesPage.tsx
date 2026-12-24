import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { EmptyState } from '@/components/EmptyState';
import { guard } from '@/components/guard';
import { ListIcon, PlayIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { useRoutines } from '@/features/routines/hooks';
import { routineActions } from '@/features/routines/routineActions';
import { useStartRoutine } from '@/features/routines/useStartRoutine';
import { strings } from '@/lib/strings';

export function RoutinesPage() {
  const navigate = useNavigate();
  const routines = useRoutines();
  const startRoutine = useStartRoutine();

  const create = () => {
    void guard(
      routineActions
        .createRoutine(strings.routines.defaultName)
        .then((routine) => navigate(`/routines/${routine.id}`)),
    );
  };

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-40">
      <PageHeader title={strings.routines.title} />
      <main className="flex flex-col gap-2 p-3">
        {routines === undefined && <p className="text-slate-400">{strings.common.loading}</p>}
        {routines?.length === 0 && <EmptyState icon={<ListIcon />} text={strings.routines.empty} />}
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
                onClick={() => void guard(startRoutine(routine.id))}
              >
                <PlayIcon width={16} height={16} /> {strings.routines.start}
              </Button>
            </li>
          ))}
        </ul>
        <Button variant="secondary" block className="mt-2" onClick={create}>
          + {strings.routines.create}
        </Button>
      </main>
    </div>
  );
}
