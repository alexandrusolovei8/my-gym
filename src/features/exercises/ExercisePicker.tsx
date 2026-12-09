import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { BottomSheet } from '@/components/BottomSheet';
import { Button } from '@/components/Button';
import { MUSCLE_GROUPS, type MuscleGroup, type SetMeasure, type UUID } from '@/db/types';
import { workoutActions } from '@/features/workout/workoutActions';
import { normalizeText } from '@/lib/text';
import { strings } from '@/lib/strings';
import { MuscleGroupSelect } from './MuscleGroupSelect';
import { useExerciseSearch } from './useExerciseSearch';

interface ExercisePickerProps {
  /** Where the back arrow goes. */
  backTo: string;
  /** Exercises already chosen: shown as "Añadido" and not selectable. */
  addedIds: ReadonlySet<UUID>;
  onPick: (exerciseId: UUID) => Promise<void>;
  /** Heading for screen readers and the page (defaults to "Añadir ejercicio"). */
  title?: string;
}

/** Full-screen exercise search with muscle-group chips and "create" fallback. */
export function ExercisePicker({
  backTo,
  addedIds,
  onPick,
  title = strings.exercisePicker.title,
}: ExercisePickerProps) {
  const [query, setQuery] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup | undefined>(undefined);
  const searchRef = useRef<HTMLInputElement>(null);
  // Creating asks for the category (prefilled from the active filter) and
  // whether it is logged in reps or seconds, so it shows up under that filter.
  const [draft, setDraft] = useState<{ muscleGroup: MuscleGroup; measure: SetMeasure } | null>(
    null,
  );
  const closeDraft = useCallback(() => {
    setDraft(null);
  }, []);

  const results = useExerciseSearch({
    query,
    ...(muscleGroup !== undefined && { muscleGroup }),
  });

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  const trimmed = query.trim();
  const canCreate =
    trimmed !== '' &&
    results !== undefined &&
    !results.some((exercise) => normalizeText(exercise.name) === normalizeText(trimmed));

  const pick = onPick;

  const createAndPick = async () => {
    if (!draft) return;
    const exercise = await workoutActions.createCustomExercise(
      trimmed,
      draft.muscleGroup,
      draft.measure,
    );
    setDraft(null);
    await pick(exercise.id);
  };

  const chip = (active: boolean) =>
    `shrink-0 rounded-full px-4 py-2 text-sm font-medium min-h-11 focus-visible:outline-2 focus-visible:outline-emerald-400 ${active ? 'bg-emerald-500 text-slate-950' : 'bg-slate-800 text-slate-300'}`;

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col">
      <header className="sticky top-0 z-30 flex flex-col gap-2 border-b border-slate-800 bg-slate-950/95 px-3 pt-[calc(0.75rem+env(safe-area-inset-top))] pb-3 backdrop-blur">
        <h1 className="sr-only">{title}</h1>
        <div className="flex items-center gap-2">
          <Link
            to={backTo}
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
            className="min-h-11 w-full rounded-xl bg-slate-800 px-4 text-base text-slate-100 placeholder:text-slate-400 focus:outline-2 focus:outline-emerald-400"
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
                const isAdded = addedIds.has(exercise.id);
                return (
                  <li key={exercise.id}>
                    <button
                      type="button"
                      disabled={isAdded}
                      className="flex min-h-14 w-full items-center justify-between gap-3 px-1 text-left hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-60"
                      onClick={() => void pick(exercise.id)}
                    >
                      <span className="text-slate-100">{exercise.name}</span>
                      <span className="shrink-0 text-right text-sm text-slate-400">
                        {isAdded
                          ? `✓ ${strings.exercisePicker.alreadyAdded}`
                          : `${strings.muscleGroups[exercise.muscleGroup]} · ${strings.equipment[exercise.equipment]}`}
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
                onClick={() => {
                  setDraft({ muscleGroup: muscleGroup ?? 'other', measure: 'reps' });
                }}
              >
                + {strings.exercisePicker.create(trimmed)}
              </button>
            )}
          </>
        )}
      </main>

      <BottomSheet
        open={draft !== null}
        title={strings.exercisePicker.newExerciseTitle(trimmed)}
        onClose={closeDraft}
      >
        {draft && (
          <form
            className="flex flex-col gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              void createAndPick();
            }}
          >
            <MuscleGroupSelect
              value={draft.muscleGroup}
              onChange={(group) => {
                setDraft({ ...draft, muscleGroup: group });
              }}
            />
            <fieldset className="flex flex-col gap-1">
              <legend className="mb-1 text-sm font-medium text-slate-300">
                {strings.exercisePicker.measureLabel}
              </legend>
              <div className="grid grid-cols-2 gap-2">
                {(['reps', 'time'] as const).map((measure) => (
                  <button
                    key={measure}
                    type="button"
                    aria-pressed={draft.measure === measure}
                    className={chip(draft.measure === measure)}
                    onClick={() => {
                      setDraft({ ...draft, measure });
                    }}
                  >
                    {measure === 'time'
                      ? strings.exercisePicker.measureTime
                      : strings.exercisePicker.measureReps}
                  </button>
                ))}
              </div>
            </fieldset>
            <p className="text-sm text-slate-400">{strings.exercisePicker.categoryHint}</p>
            <Button type="submit" block>
              {strings.exercisePicker.createAndAdd}
            </Button>
            <Button type="button" variant="secondary" block onClick={closeDraft}>
              {strings.common.cancel}
            </Button>
          </form>
        )}
      </BottomSheet>
    </div>
  );
}
