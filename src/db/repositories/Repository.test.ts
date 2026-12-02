import { EntityNotFoundError } from '../errors';
import { createTestDb } from '@/tests/db';

describe('Repository (via RoutineRepository)', () => {
  let ctx: ReturnType<typeof createTestDb>;

  beforeEach(() => {
    ctx = createTestDb();
  });

  afterEach(async () => {
    await ctx.dispose();
  });

  it('creates an entity with a UUID and timestamps', async () => {
    const routine = await ctx.repos.routines.create({ name: 'Torso', items: [] });

    expect(routine.id).toMatch(/^[0-9a-f-]{36}$/);
    expect(routine.createdAt).toBe(routine.updatedAt);
    expect(routine.deletedAt).toBeUndefined();
    await expect(ctx.repos.routines.getById(routine.id)).resolves.toEqual(routine);
  });

  it('keeps an explicit id when one is given', async () => {
    const routine = await ctx.repos.routines.create({ id: 'fixed-id', name: 'Pierna', items: [] });
    expect(routine.id).toBe('fixed-id');
  });

  it('updates fields and bumps updatedAt but not createdAt', async () => {
    const routine = await ctx.repos.routines.create({ name: 'Torso', items: [] });

    const updated = await ctx.repos.routines.update(routine.id, { name: 'Torso A' });

    expect(updated.name).toBe('Torso A');
    expect(updated.createdAt).toBe(routine.createdAt);
    expect(updated.updatedAt).toBeGreaterThan(routine.updatedAt);
    await expect(ctx.repos.routines.getById(routine.id)).resolves.toEqual(updated);
  });

  it('throws EntityNotFoundError when updating a missing entity', async () => {
    await expect(ctx.repos.routines.update('missing', { name: 'x' })).rejects.toBeInstanceOf(
      EntityNotFoundError,
    );
  });

  it('soft-deletes: hides the entity from reads but keeps the row', async () => {
    const keep = await ctx.repos.routines.create({ name: 'Keep', items: [] });
    const gone = await ctx.repos.routines.create({ name: 'Gone', items: [] });

    await ctx.repos.routines.softDelete(gone.id);

    await expect(ctx.repos.routines.getById(gone.id)).resolves.toBeUndefined();
    await expect(ctx.repos.routines.getAll()).resolves.toEqual([keep]);
    await expect(ctx.repos.routines.count()).resolves.toBe(1);

    const raw = await ctx.db.routines.get(gone.id);
    expect(raw?.deletedAt).toBeDefined();
    expect(raw?.updatedAt).toBe(raw?.deletedAt);
  });

  it('does not update a soft-deleted entity', async () => {
    const routine = await ctx.repos.routines.create({ name: 'Torso', items: [] });
    await ctx.repos.routines.softDelete(routine.id);

    await expect(ctx.repos.routines.update(routine.id, { name: 'x' })).rejects.toBeInstanceOf(
      EntityNotFoundError,
    );
  });

  it('restores a soft-deleted entity', async () => {
    const routine = await ctx.repos.routines.create({ name: 'Torso', items: [] });
    await ctx.repos.routines.softDelete(routine.id);

    const restored = await ctx.repos.routines.restore(routine.id);

    expect(restored).not.toHaveProperty('deletedAt');
    await expect(ctx.repos.routines.getById(routine.id)).resolves.toEqual(restored);
  });

  it('lists routines sorted by name', async () => {
    await ctx.repos.routines.create({ name: 'Pierna', items: [] });
    await ctx.repos.routines.create({ name: 'Empuje', items: [] });

    const names = (await ctx.repos.routines.listByName()).map((r) => r.name);
    expect(names).toEqual(['Empuje', 'Pierna']);
  });
});

describe('Repository.getMany', () => {
  it('returns only existing, active entities', async () => {
    const ctx = createTestDb();
    const a = await ctx.repos.routines.create({ name: 'A', items: [] });
    const b = await ctx.repos.routines.create({ name: 'B', items: [] });
    await ctx.repos.routines.softDelete(b.id);

    await expect(ctx.repos.routines.getMany([a.id, b.id, 'missing'])).resolves.toEqual([a]);
    await ctx.dispose();
  });
});
