import type { Equipment, MuscleGroup, SetMeasure } from '../types';

export interface SeedExercise {
  /**
   * Fixed id for an entry whose name changed after release, so existing
   * workouts keep pointing to it. Otherwise the id is derived from the name.
   */
  id?: string;
  name: string;
  muscleGroup: MuscleGroup;
  equipment: Equipment;
  /** `time` for holds (isometrics), logged in seconds. */
  measure?: SetMeasure;
}

/** Built-in exercise catalogue (Spanish names). Ids are derived from the name unless fixed. */
export const SEED_EXERCISES: readonly SeedExercise[] = [
  // Pecho
  { name: 'Press de banca', muscleGroup: 'chest', equipment: 'barbell' },
  { name: 'Press de banca inclinado', muscleGroup: 'chest', equipment: 'barbell' },
  { name: 'Press de banca declinado', muscleGroup: 'chest', equipment: 'barbell' },
  { name: 'Press con mancuernas', muscleGroup: 'chest', equipment: 'dumbbell' },
  { name: 'Press inclinado con mancuernas', muscleGroup: 'chest', equipment: 'dumbbell' },
  { name: 'Aperturas con mancuernas', muscleGroup: 'chest', equipment: 'dumbbell' },
  { name: 'Cruce de poleas', muscleGroup: 'chest', equipment: 'cable' },
  { name: 'Press de pecho en máquina', muscleGroup: 'chest', equipment: 'machine' },
  { name: 'Contractora de pecho (pec deck)', muscleGroup: 'chest', equipment: 'machine' },
  { name: 'Flexiones', muscleGroup: 'chest', equipment: 'bodyweight' },
  { name: 'Fondos en paralelas', muscleGroup: 'chest', equipment: 'bodyweight' },

  // Espalda
  { name: 'Dominadas', muscleGroup: 'back', equipment: 'bodyweight' },
  { name: 'Dominadas supinas', muscleGroup: 'back', equipment: 'bodyweight' },
  { name: 'Jalón al pecho', muscleGroup: 'back', equipment: 'cable' },
  { name: 'Jalón con agarre estrecho', muscleGroup: 'back', equipment: 'cable' },
  { name: 'Remo con barra', muscleGroup: 'back', equipment: 'barbell' },
  { name: 'Remo con mancuerna', muscleGroup: 'back', equipment: 'dumbbell' },
  { name: 'Remo sentado en polea', muscleGroup: 'back', equipment: 'cable' },
  { name: 'Remo en máquina', muscleGroup: 'back', equipment: 'machine' },
  { name: 'Remo en barra T', muscleGroup: 'back', equipment: 'barbell' },
  { name: 'Pullover en polea', muscleGroup: 'back', equipment: 'cable' },
  { name: 'Peso muerto', muscleGroup: 'back', equipment: 'barbell' },

  // Hombros
  { name: 'Press militar', muscleGroup: 'shoulders', equipment: 'barbell' },
  { name: 'Press de hombros con mancuernas', muscleGroup: 'shoulders', equipment: 'dumbbell' },
  { name: 'Press de hombros en máquina', muscleGroup: 'shoulders', equipment: 'machine' },
  { name: 'Elevaciones laterales', muscleGroup: 'shoulders', equipment: 'dumbbell' },
  { name: 'Elevaciones laterales en polea', muscleGroup: 'shoulders', equipment: 'cable' },
  { name: 'Elevaciones frontales', muscleGroup: 'shoulders', equipment: 'dumbbell' },
  { name: 'Pájaros (deltoides posterior)', muscleGroup: 'shoulders', equipment: 'dumbbell' },
  { name: 'Face pull', muscleGroup: 'shoulders', equipment: 'cable' },
  { name: 'Encogimientos de hombros', muscleGroup: 'shoulders', equipment: 'dumbbell' },

  // Bíceps
  { name: 'Curl con barra', muscleGroup: 'biceps', equipment: 'barbell' },
  { name: 'Curl con barra Z', muscleGroup: 'biceps', equipment: 'barbell' },
  { name: 'Curl con mancuernas', muscleGroup: 'biceps', equipment: 'dumbbell' },
  { name: 'Curl martillo', muscleGroup: 'biceps', equipment: 'dumbbell' },
  { name: 'Curl predicador', muscleGroup: 'biceps', equipment: 'machine' },
  { name: 'Curl en polea', muscleGroup: 'biceps', equipment: 'cable' },
  { name: 'Curl concentrado', muscleGroup: 'biceps', equipment: 'dumbbell' },

  // Tríceps
  { name: 'Extensión de tríceps en polea', muscleGroup: 'triceps', equipment: 'cable' },
  { name: 'Extensión de tríceps con cuerda', muscleGroup: 'triceps', equipment: 'cable' },
  { name: 'Press francés', muscleGroup: 'triceps', equipment: 'barbell' },
  { name: 'Extensión de tríceps sobre la cabeza', muscleGroup: 'triceps', equipment: 'dumbbell' },
  { name: 'Press de banca agarre cerrado', muscleGroup: 'triceps', equipment: 'barbell' },
  { name: 'Fondos en banco', muscleGroup: 'triceps', equipment: 'bodyweight' },
  { name: 'Patada de tríceps', muscleGroup: 'triceps', equipment: 'dumbbell' },

  // Cuádriceps
  { name: 'Sentadilla', muscleGroup: 'quads', equipment: 'barbell' },
  { name: 'Sentadilla frontal', muscleGroup: 'quads', equipment: 'barbell' },
  { name: 'Sentadilla goblet', muscleGroup: 'quads', equipment: 'dumbbell' },
  { name: 'Sentadilla búlgara', muscleGroup: 'quads', equipment: 'dumbbell' },
  { name: 'Prensa de piernas', muscleGroup: 'quads', equipment: 'machine' },
  { name: 'Sentadilla hack', muscleGroup: 'quads', equipment: 'machine' },
  { name: 'Extensión de cuádriceps', muscleGroup: 'quads', equipment: 'machine' },
  { name: 'Zancadas', muscleGroup: 'quads', equipment: 'dumbbell' },
  // Isométricos: se registran en segundos.
  {
    name: 'Sentadilla isométrica en pared',
    muscleGroup: 'quads',
    equipment: 'bodyweight',
    measure: 'time',
  },
  {
    name: 'Sentadilla española isométrica',
    muscleGroup: 'quads',
    equipment: 'other',
    measure: 'time',
  },
  {
    name: 'Sentadilla isométrica contra pines',
    muscleGroup: 'quads',
    equipment: 'barbell',
    measure: 'time',
  },
  { name: 'Zancada isométrica', muscleGroup: 'quads', equipment: 'dumbbell', measure: 'time' },

  // Isquiotibiales
  { name: 'Peso muerto rumano', muscleGroup: 'hamstrings', equipment: 'barbell' },
  { name: 'Curl femoral tumbado', muscleGroup: 'hamstrings', equipment: 'machine' },
  { name: 'Curl femoral sentado', muscleGroup: 'hamstrings', equipment: 'machine' },
  {
    id: 'seed-buenos-dias',
    name: 'Buenos días (good morning)',
    muscleGroup: 'hamstrings',
    equipment: 'barbell',
  },
  {
    name: 'Tirón isométrico a medio muslo (IMTP)',
    muscleGroup: 'hamstrings',
    equipment: 'barbell',
    measure: 'time',
  },
  {
    name: 'Puente isométrico de isquios',
    muscleGroup: 'hamstrings',
    equipment: 'bodyweight',
    measure: 'time',
  },

  // Glúteos
  { name: 'Hip thrust', muscleGroup: 'glutes', equipment: 'barbell' },
  { name: 'Puente de glúteos', muscleGroup: 'glutes', equipment: 'bodyweight' },
  { name: 'Patada de glúteo en polea', muscleGroup: 'glutes', equipment: 'cable' },
  { name: 'Abducción de cadera en máquina', muscleGroup: 'glutes', equipment: 'machine' },
  {
    name: 'Puente de glúteos isométrico',
    muscleGroup: 'glutes',
    equipment: 'bodyweight',
    measure: 'time',
  },

  // Gemelos
  { name: 'Elevación de talones de pie', muscleGroup: 'calves', equipment: 'machine' },
  { name: 'Elevación de talones sentado', muscleGroup: 'calves', equipment: 'machine' },
  {
    name: 'Elevación de talones isométrica',
    muscleGroup: 'calves',
    equipment: 'bodyweight',
    measure: 'time',
  },

  // Core
  { name: 'Plancha', muscleGroup: 'core', equipment: 'bodyweight', measure: 'time' },
  { name: 'Crunch abdominal', muscleGroup: 'core', equipment: 'bodyweight' },
  { name: 'Elevación de piernas colgado', muscleGroup: 'core', equipment: 'bodyweight' },
  { name: 'Crunch en polea', muscleGroup: 'core', equipment: 'cable' },
  { name: 'Rueda abdominal', muscleGroup: 'core', equipment: 'other' },
  { name: 'Russian twist', muscleGroup: 'core', equipment: 'bodyweight' },

  // Pliometría: se registran las repeticiones (saltos) por serie.
  { name: 'Saltos al cajón (box jump)', muscleGroup: 'plyometrics', equipment: 'other' },
  { name: 'Salto en profundidad (drop jump)', muscleGroup: 'plyometrics', equipment: 'other' },
  {
    name: 'Salto vertical con contramovimiento (CMJ)',
    muscleGroup: 'plyometrics',
    equipment: 'bodyweight',
  },
  { name: 'Salto de longitud a pies juntos', muscleGroup: 'plyometrics', equipment: 'bodyweight' },
  { name: 'Sentadilla con salto', muscleGroup: 'plyometrics', equipment: 'bodyweight' },
  { name: 'Sentadilla con salto con peso', muscleGroup: 'plyometrics', equipment: 'dumbbell' },
  { name: 'Salto con barra hexagonal', muscleGroup: 'plyometrics', equipment: 'barbell' },
  { name: 'Saltos con vallas', muscleGroup: 'plyometrics', equipment: 'other' },
  { name: 'Saltos de tobillo (pogo jumps)', muscleGroup: 'plyometrics', equipment: 'bodyweight' },
  { name: 'Saltos en zancada alternos', muscleGroup: 'plyometrics', equipment: 'bodyweight' },
  { name: 'Saltos laterales (skater)', muscleGroup: 'plyometrics', equipment: 'bodyweight' },
  { name: 'Saltos a una pierna', muscleGroup: 'plyometrics', equipment: 'bodyweight' },
  { name: 'Multisaltos (bounding)', muscleGroup: 'plyometrics', equipment: 'bodyweight' },
  { name: 'Lanzamiento de balón medicinal', muscleGroup: 'plyometrics', equipment: 'other' },
];
