import type { Backup } from '../backup/schema';
import { BACKUP_APP, BACKUP_SCHEMA_VERSION } from '../backup/schema';
import { importBackup } from '../backup/backup';
import type { GymLogDB } from '../database';
import { seedExerciseId } from '../seed/seedExercises';
import type { Routine, Workout, WorkoutSet } from '../types';

/** Every demo row has an id with this prefix, so it can be removed without touching real data. */
export const DEMO_ID_PREFIX = 'demo-';

const DAY_MS = 86_400_000;
const WEEKS = 16;
/** Monday, Wednesday and Friday. */
const TRAINING_WEEKDAYS = [1, 3, 5];

interface DemoLift {
  name: string;
  startKg: number;
  /** kg added every two weeks of training. */
  progressKg: number;
  reps: number;
  sets: number;
}

const DEMO_DAYS: { routine: string; lifts: DemoLift[] }[] = [
  {
    routine: 'Torso',
    lifts: [
      { name: 'Press de banca', startKg: 60, progressKg: 2.5, reps: 8, sets: 3 },
      { name: 'Remo con barra', startKg: 50, progressKg: 2.5, reps: 10, sets: 3 },
      { name: 'Press militar', startKg: 35, progressKg: 1.25, reps: 8, sets: 3 },
      { name: 'Curl con barra', startKg: 25, progressKg: 1.25, reps: 10, sets: 2 },
    ],
  },
  {
    routine: 'Pierna',
    lifts: [
      { name: 'Sentadilla', startKg: 80, progressKg: 5, reps: 6, sets: 3 },
      { name: 'Peso muerto rumano', startKg: 70, progressKg: 2.5, reps: 8, sets: 3 },
      { name: 'Prensa de piernas', startKg: 140, progressKg: 10, reps: 10, sets: 3 },
      { name: 'Elevación de talones de pie', startKg: 40, progressKg: 2.5, reps: 12, sets: 3 },
    ],
  },
];

/** Small deterministic PRNG (mulberry32), so the demo is the same every time. */
function createRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  };
}

const roundToPlate = (kg: number, plate: number) => Math.round(kg / plate) * plate;

/**
 * About 16 weeks of realistic training ending before `now`: an upper/lower
 * split three days a week with steady progress, a few missed sessions and
 * the odd bad day. Uses the built-in exercises, so it needs the seed.
 */
export function generateDemoBackup(now: number, seed = 42): Backup {
  const random = createRandom(seed);
  const routines: Routine[] = DEMO_DAYS.map((day, index) => {
    const created = now - WEEKS * 7 * DAY_MS;
    return {
      id: `${DEMO_ID_PREFIX}routine-${String(index + 1)}`,
      name: day.routine,
      createdAt: created,
      updatedAt: created,
      items: day.lifts.map((lift, order) => ({
        exerciseId: seedExerciseId(lift.name),
        order,
        targetSets: lift.sets,
        targetReps: String(lift.reps),
      })),
    };
  });

  const workouts: Workout[] = [];
  const sets: WorkoutSet[] = [];
  const firstDay = new Date(now - WEEKS * 7 * DAY_MS);
  firstDay.setHours(18, 30, 0, 0);

  let session = 0;
  for (let day = 0; day < WEEKS * 7; day++) {
    const date = new Date(firstDay);
    date.setDate(firstDay.getDate() + day);
    const startedAt = date.getTime() + Math.floor(random() * 40) * 60_000;
    if (startedAt >= now - DAY_MS / 2) break;
    if (!TRAINING_WEEKDAYS.includes(date.getDay())) continue;
    // Real life: some sessions get skipped (but never a whole week).
    if (date.getDay() !== 1 && random() < 0.12) continue;

    const plan = DEMO_DAYS[session % DEMO_DAYS.length];
    const routine = routines[session % DEMO_DAYS.length];
    if (!plan || !routine) continue;
    const weeksIn = Math.floor(day / 14);
    const durationMs = (55 + Math.floor(random() * 25)) * 60_000;
    const workoutId = `${DEMO_ID_PREFIX}workout-${String(session + 1).padStart(3, '0')}`;
    workouts.push({
      id: workoutId,
      routineId: routine.id,
      startedAt,
      endedAt: startedAt + durationMs,
      createdAt: startedAt,
      updatedAt: startedAt + durationMs,
    });

    let order = 0;
    const badDay = random() < 0.15;
    for (const lift of plan.lifts) {
      const plate = lift.startKg >= 100 ? 5 : 2.5;
      const weightKg = roundToPlate(
        lift.startKg + weeksIn * lift.progressKg - (badDay ? lift.progressKg : 0),
        lift.progressKg < 2.5 ? 1.25 : plate,
      );
      for (let s = 0; s < lift.sets; s++) {
        // The last set is sometimes a rep or two short.
        const reps =
          s === lift.sets - 1 && random() < 0.4
            ? lift.reps - 1 - Math.floor(random() * 2)
            : lift.reps;
        const at = startedAt + (order + 1) * 3 * 60_000;
        sets.push({
          id: `${workoutId}-set-${String(order + 1).padStart(2, '0')}`,
          workoutId,
          exerciseId: seedExerciseId(lift.name),
          order,
          weightKg,
          reps,
          type: 'normal',
          completed: true,
          createdAt: at,
          updatedAt: at,
        });
        order++;
      }
    }
    session++;
  }

  return {
    app: BACKUP_APP,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: now,
    data: { exercises: [], routines, workouts, sets },
  };
}

/** Merges the demo into the database (real data is never overwritten: ids differ). */
export async function loadDemoData(db: GymLogDB, now = Date.now()): Promise<void> {
  await importBackup(db, generateDemoBackup(now));
}

/** Whether any demo row is present. */
export async function hasDemoData(db: GymLogDB): Promise<boolean> {
  return (await db.workouts.where('id').startsWith(DEMO_ID_PREFIX).count()) > 0;
}

/**
 * Deletes every demo row for good (not a soft delete: demo data must not
 * linger in backups). Real data, including workouts edited by hand, stays.
 */
export async function removeDemoData(db: GymLogDB): Promise<void> {
  await db.transaction('rw', [db.routines, db.workouts, db.sets], async () => {
    await Promise.all([
      ...[db.routines, db.workouts, db.sets].map((table) =>
        table.where('id').startsWith(DEMO_ID_PREFIX).delete(),
      ),
      // Sets the user added by hand to a demo workout.
      db.sets.where('workoutId').startsWith(DEMO_ID_PREFIX).delete(),
    ]);
  });
}
