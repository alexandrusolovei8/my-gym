import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { MUSCLE_GROUPS, type MuscleGroup, type UUID } from '@/db/types';
import { useExerciseSearch } from '@/features/exercises/useExerciseSearch';
import { useActiveWorkout, useWorkoutSets } from '@/features/workout/hooks';
import { workoutActions } from '@/features/workout/workoutActions';
import { normalizeText } from '@/lib/text';
import { strings } from '@/lib/strings';

export function AddExercisePage() {
  const navigate = useNavigate();
  const workout = useActiveWorkout();
  const sets = useWorkoutSets(workout?.id);
  const [query, setQuery] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup | undefined>(undefined);
  const searchRef = useRef<HTMLInputElement>(null);

  const results = useExerciseSearch({
    query,
    ...(muscleGroup !== undefined && { muscleGroup }),
  });

  const added = useMemo(() => new Set(sets?.map((set) => set.exerciseId)), [sets]);

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  if (workout === null) return <Navigate to="/" replace />;

  const trimmed = query.trim();
  const canCreate =
    trimmed !== '' &&
    results !== undefined &&
    !results.some((exercise) => normalizeText(exercise.name) === normalizeText(trimmed));

  const pick = async (exerciseId: UUID) => {
    if (!workout) return;
    await workoutActions.addExercise(workout.id, exerciseId);
    await navigate('/workout');
  };

  const createAndPick = async () => {
    const exercise = await workoutActions.createCustomExercise(trimmed, muscleGroup);
    await pick(exercise.id);
  };

  const chip = (active: boolean) =>
    `shrink-0 rounded-full px-4 py-2 text-sm font-medium min-h-11 focus-visible:outline-2 focus-visible:outline-emerald-400 ${active ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`;

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="sticky top-0 z-30 flex flex-col gap-2 border-b border-slate-800 bg-slate-950/95 p-3 backdrop-blur">
        <h1 className="sr-only">{strings.exercisePicker.title}</h1>
        <div className="flex items-center gap-2">
          <Link
            to="/workout"
            aria-label={strings.common.back}
            className="flex size-11 shrink-0 items-center justify-center rounded-lg text-2xl text-slate-300 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
          >
            ←
          </Link>
          <input
            ref={searchRef}
            type="search"
            aria-label={strings.exercisePicker.searchLabel}
            placeholder={strings.exercisePicker.searchPlaceholder}
            className="min-h-11 w-full rounded-xl bg-slate-800 px-4 text-base text-slate-100 placeholder:text-slate-500 focus:outline-2 focus:outline-emerald-400"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
            }}
          />
        </div>
        <div
          role="group"
          aria-label={strings.exercisePicker.filtersLabel}
          className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1"
        >
          <button
            type="button"
            className={chip(muscleGroup === undefined)}
            aria-pressed={muscleGroup === undefined}
            onClick={() => {
              setMuscleGroup(undefined);
            }}
          >
            {strings.exercisePicker.all}
          </button>
          {MUSCLE_GROUPS.map((group) => (
            <button
              key={group}
              type="button"
              className={chip(muscleGroup === group)}
              aria-pressed={muscleGroup === group}
              onClick={() => {
                setMuscleGroup(group);
              }}
            >
              {strings.muscleGroups[group]}
            </button>
          ))}
        </div>
      </header>

      <main className="flex-1 p-3">
        {results === undefined ? (
          <p className="text-slate-400">{strings.common.loading}</p>
        ) : (
          <>
            {results.length === 0 && (
              <p className="py-4 text-center text-slate-400">{strings.exercisePicker.noResults}</p>
            )}
            <ul className="flex flex-col divide-y divide-slate-800">
              {results.map((exercise) => {
                const isAdded = added.has(exercise.id);
                return (
                  <li key={exercise.id}>
                    <button
                      type="button"
                      disabled={isAdded}
                      className="flex min-h-14 w-full items-center justify-between gap-3 px-1 text-left hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-60"
                      onClick={() => void pick(exercise.id)}
                    >
                      <span className="text-slate-100">{exercise.name}</span>
                      <span className="shrink-0 text-sm text-slate-500">
                        {isAdded
                          ? `✓ ${strings.exercisePicker.alreadyAdded}`
                          : strings.equipment[exercise.equipment]}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {canCreate && (
              <button
                type="button"
                className="mt-3 flex min-h-14 w-full items-center justify-center rounded-2xl border-2 border-dashed border-slate-700 font-semibold text-emerald-400 focus-visible:outline-2 focus-visible:outline-emerald-400"
                onClick={() => void createAndPick()}
              >
                + {strings.exercisePicker.create(trimmed)}
              </button>
            )}
          </>
        )}
      </main>
    </div>
  );
}
