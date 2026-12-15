import { useCallback } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { TrashIcon } from '@/components/icons';
import { PageHeader } from '@/components/PageHeader';
import { DeleteRoutineSheet } from '@/features/routines/DeleteRoutineSheet';
import { useRoutine } from '@/features/routines/hooks';
import { routineActions } from '@/features/routines/routineActions';
import { RoutineItemRow } from '@/features/routines/RoutineItemRow';
import { useDeleteRoutine } from '@/features/routines/useDeleteRoutine';
import { useStartRoutine } from '@/features/routines/useStartRoutine';
import { normalizeOrder } from '@/lib/routineItems';
import { strings } from '@/lib/strings';

export function RoutineEditorPage() {
  const { routineId } = useParams();
  const navigate = useNavigate();
  const routine = useRoutine(routineId);
  const startRoutine = useStartRoutine();
  const backToList = useCallback(() => navigate('/routines', { replace: true }), [navigate]);
  const deletion = useDeleteRoutine(backToList);

  if (routine === null) return <Navigate to="/routines" replace />;
  if (routine === undefined) return <p className="p-6 text-slate-400">{strings.common.loading}</p>;

  const items = normalizeOrder(routine.items);

  return (
    <div className="mx-auto min-h-dvh max-w-md pb-28">
      <PageHeader
        title={strings.routines.editTitle}
        backTo="/routines"
        actions={
          <button
            type="button"
            aria-label={strings.routines.delete}
            className="flex size-11 items-center justify-center rounded-lg text-rose-400 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
            onClick={() => {
              deletion.request(routine);
            }}
          >
            <TrashIcon />
          </button>
        }
      />

      <main className="flex flex-col gap-3 p-2">
        <label className="flex flex-col gap-1 px-1 text-sm font-medium text-slate-400">
          {strings.routines.nameLabel}
          <input
            key={routine.name}
            defaultValue={routine.name}
            className="min-h-12 rounded-xl bg-slate-900 px-4 text-lg font-semibold text-slate-100 focus:outline-2 focus:outline-emerald-400"
            onFocus={(event) => {
              event.currentTarget.select();
            }}
            onBlur={(event) => void routineActions.rename(routine.id, event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') event.currentTarget.blur();
            }}
          />
        </label>

        {items.length === 0 && (
          <p className="py-4 text-center text-slate-400">{strings.routines.noExercises}</p>
        )}
        <ol className="flex flex-col gap-2">
          {items.map((item, index) => (
            <RoutineItemRow
              key={item.exerciseId}
              routineId={routine.id}
              item={item}
              isFirst={index === 0}
              isLast={index === items.length - 1}
            />
          ))}
        </ol>

        <Link
          to={`/routines/${routine.id}/add`}
          className="flex min-h-14 items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 text-lg font-semibold text-slate-300 hover:border-emerald-500 hover:text-emerald-400 focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          + {strings.routines.addExercise}
        </Link>

        <Button block disabled={items.length === 0} onClick={() => void startRoutine(routine.id)}>
          ▶ {strings.routines.startWorkout}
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
