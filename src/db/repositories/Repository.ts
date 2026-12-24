import type { Table } from 'dexie';
import { systemClock, type Clock } from '../clock';
import { EntityNotFoundError } from '../errors';
import type { BaseEntity, UUID } from '../types';

type SystemFields = 'id' | 'createdAt' | 'updatedAt' | 'deletedAt';

/** Data needed to create an entity. `id` is optional (generated if missing). */
export type NewEntity<T extends BaseEntity> = Omit<T, SystemFields> & { id?: UUID };

/** Fields a caller may change. System fields are managed by the repository. */
export type EntityPatch<T extends BaseEntity> = Partial<Omit<T, SystemFields>>;

export const isActive = (entity: BaseEntity): boolean => entity.deletedAt === undefined;

/**
 * Generic CRUD with automatic timestamps and soft delete.
 * Read methods never return soft-deleted entities.
 */
export class Repository<T extends BaseEntity> {
  constructor(
    protected readonly table: Table<T, UUID>,
    protected readonly entityName: string,
    protected readonly clock: Clock = systemClock,
  ) {}

  async create(input: NewEntity<T>): Promise<T> {
    const now = this.clock();
    const { id = crypto.randomUUID(), ...data } = input;
    const entity = { ...data, id, createdAt: now, updatedAt: now } as T;
    await this.table.add(entity);
    return entity;
  }

  async getById(id: UUID): Promise<T | undefined> {
    const entity = await this.table.get(id);
    return entity && isActive(entity) ? entity : undefined;
  }

  /** Active entities with the given ids (missing or deleted ones are skipped). */
  async getMany(ids: readonly UUID[]): Promise<T[]> {
    const entities = await this.table.bulkGet([...ids]);
    return entities.filter((entity): entity is T => entity !== undefined && isActive(entity));
  }

  async getAll(): Promise<T[]> {
    return this.table.filter(isActive).toArray();
  }

  async count(): Promise<number> {
    return this.table.filter(isActive).count();
  }

  async update(id: UUID, patch: EntityPatch<T>): Promise<T> {
    return this.table.db.transaction('rw', this.table, async () => {
      const current = await this.getById(id);
      if (!current) {
        throw new EntityNotFoundError(this.entityName, id);
      }
      const next: T = { ...current, ...patch, updatedAt: this.clock() };
      await this.table.put(next);
      return next;
    });
  }

  /**
   * Read-modify-write inside a transaction: `change` receives the stored entity
   * and returns the patch to apply. Safe against concurrent edits (fast taps).
   */
  async modify(id: UUID, change: (current: T) => EntityPatch<T>): Promise<T> {
    return this.table.db.transaction('rw', this.table, async () => {
      const current = await this.getById(id);
      if (!current) {
        throw new EntityNotFoundError(this.entityName, id);
      }
      return this.update(id, change(current));
    });
  }

  /**
   * Like `modify`, but `change` returns the whole entity, so optional fields can
   * be removed (a patch can only set them).
   */
  async rewrite(id: UUID, change: (current: T) => T): Promise<T> {
    return this.table.db.transaction('rw', this.table, async () => {
      const current = await this.getById(id);
      if (!current) {
        throw new EntityNotFoundError(this.entityName, id);
      }
      const next: T = { ...change(current), updatedAt: this.clock() };
      await this.table.put(next);
      return next;
    });
  }

  /** Marks the entity as deleted without removing it, so it can be synced later. */
  async softDelete(id: UUID): Promise<void> {
    await this.table.db.transaction('rw', this.table, async () => {
      const current = await this.getById(id);
      if (!current) {
        throw new EntityNotFoundError(this.entityName, id);
      }
      const now = this.clock();
      await this.table.put({ ...current, deletedAt: now, updatedAt: now });
    });
  }

  /** Undoes a soft delete. */
  async restore(id: UUID): Promise<T> {
    return this.table.db.transaction('rw', this.table, async () => {
      const current = await this.table.get(id);
      if (!current) {
        throw new EntityNotFoundError(this.entityName, id);
      }
      const { deletedAt: _deletedAt, ...rest } = current;
      const next = { ...rest, updatedAt: this.clock() } as T;
      await this.table.put(next);
      return next;
    });
  }
}
