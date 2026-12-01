import { compareEs } from '@/lib/text';
import type { Routine } from '../types';
import { Repository } from './Repository';

export class RoutineRepository extends Repository<Routine> {
  async listByName(): Promise<Routine[]> {
    const routines = await this.getAll();
    return routines.sort((a, b) => compareEs(a.name, b.name));
  }
}
