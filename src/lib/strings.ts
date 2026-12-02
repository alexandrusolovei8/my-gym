import type { Equipment, MuscleGroup } from '@/db/types';

/**
 * Centralised UI copy (Spanish). Keeping strings here makes a future i18n
 * migration a matter of swapping this module for a translation layer.
 */
const plural = (count: number, one: string, many: string): string =>
  `${String(count)} ${count === 1 ? one : many}`;

export const strings = {
  appName: 'GymLog',
  tagline: 'Registra tus entrenamientos, incluso sin conexión.',
  common: {
    loading: 'Cargando…',
    close: 'Cerrar',
    back: 'Volver',
    cancel: 'Cancelar',
  },
  home: {
    startWorkout: 'Empezar entrenamiento',
    continueWorkout: 'Continuar entrenamiento',
    elapsed: (duration: string): string => `En curso · ${duration}`,
  },
  workout: {
    title: 'Entrenamiento',
    elapsedLabel: 'Tiempo de entrenamiento',
    finish: 'Terminar',
    empty: 'Añade tu primer ejercicio para empezar.',
    addExercise: 'Añadir ejercicio',
    addSet: 'Añadir serie',
    exerciseOptions: (name: string): string => `Opciones de ${name}`,
    removeExercise: 'Quitar ejercicio',
    lastTime: (when: string): string => `Última vez (${when}):`,
    firstTime: 'Primera vez con este ejercicio',
    columns: { set: 'Serie', weight: 'kg', reps: 'reps', done: 'Hecha' },
    setOptions: (index: number): string => `Opciones de la serie ${String(index)}`,
    setLabel: (index: number): string => `Serie ${String(index)}`,
    weightLabel: (index: number): string => `Peso de la serie ${String(index)} en kg`,
    repsLabel: (index: number): string => `Repeticiones de la serie ${String(index)}`,
    markDone: (index: number): string => `Marcar la serie ${String(index)} como hecha`,
    markUndone: (index: number): string => `Desmarcar la serie ${String(index)}`,
    duplicateSet: 'Duplicar serie',
    deleteSet: 'Borrar serie',
  },
  stepper: {
    decrease: (label: string): string => `Restar a ${label.toLowerCase()}`,
    increase: (label: string): string => `Sumar a ${label.toLowerCase()}`,
  },
  rest: {
    label: 'Descanso',
    remaining: (time: string): string => `Descanso: quedan ${time}`,
    minus: (seconds: number): string => `Restar ${String(seconds)} segundos`,
    plus: (seconds: number): string => `Sumar ${String(seconds)} segundos`,
    skip: 'Saltar descanso',
  },
  finish: {
    title: 'Terminar entrenamiento',
    duration: 'Duración',
    exercises: 'Ejercicios',
    sets: 'Series',
    volume: 'Volumen',
    volumeValue: (kg: string): string => `${kg} kg`,
    incompleteWarning: (count: number): string =>
      `Tienes ${plural(count, 'serie', 'series')} sin completar.`,
    finishDiscardingIncomplete: 'Borrar las no completadas y terminar',
    finishKeepingAll: 'Terminar y conservarlas',
    finishConfirm: 'Terminar entrenamiento',
    nothingCompleted: 'No has completado ninguna serie.',
    discard: 'Descartar entrenamiento',
    keepTraining: 'Seguir entrenando',
  },
  exercisePicker: {
    title: 'Añadir ejercicio',
    searchLabel: 'Buscar ejercicio',
    searchPlaceholder: 'Buscar ejercicio',
    filtersLabel: 'Filtrar por grupo muscular',
    all: 'Todos',
    noResults: 'No hay ejercicios que coincidan.',
    alreadyAdded: 'Añadido',
    create: (name: string): string => `Crear «${name}»`,
  },
  muscleGroups: {
    chest: 'Pecho',
    back: 'Espalda',
    shoulders: 'Hombros',
    biceps: 'Bíceps',
    triceps: 'Tríceps',
    quads: 'Cuádriceps',
    hamstrings: 'Isquios',
    glutes: 'Glúteos',
    calves: 'Gemelos',
    core: 'Core',
    other: 'Otros',
  } satisfies Record<MuscleGroup, string>,
  equipment: {
    barbell: 'Barra',
    dumbbell: 'Mancuernas',
    machine: 'Máquina',
    cable: 'Polea',
    bodyweight: 'Peso corporal',
    other: 'Otro',
  } satisfies Record<Equipment, string>,
} as const;
