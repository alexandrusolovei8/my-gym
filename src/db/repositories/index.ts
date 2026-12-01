import { systemClock, type Clock } from '../clock';
import type { GymLogDB } from '../database';
import { ExerciseRepository } from './ExerciseRepository';
import { RoutineRepository } from './RoutineRepository';
import { WorkoutRepository } from './WorkoutRepository';
import { WorkoutSetRepository } from './WorkoutSetRepository';

export interface Repositories {
  exercises: ExerciseRepository;
  routines: RoutineRepository;
  workouts: WorkoutRepository;
  sets: WorkoutSetRepository;
}

export function createRepositories(db: GymLogDB, clock: Clock = systemClock): Repositories {
  return {
    exercises: new ExerciseRepository(db.exercises, 'Exercise', clock),
    routines: new RoutineRepository(db.routines, 'Routine', clock),
    workouts: new WorkoutRepository(db.workouts, 'Workout', clock),
    sets: new WorkoutSetRepository(db.sets, db.workouts, clock),
  };
}

export type { ExerciseSearch } from './ExerciseRepository';
export type { LastSession, LastSessionOptions } from './WorkoutSetRepository';
export type { EntityPatch, NewEntity } from './Repository';
