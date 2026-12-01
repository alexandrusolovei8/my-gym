import { createTestDb } from '@/tests/db';

describe('WorkoutRepository', () => {
  let ctx: ReturnType<typeof createTestDb>;

  beforeEach(() => {
    ctx = createTestDb();
  });

  afterEach(async () => {
    await ctx.dispose();
  });

  it('lists active workouts most recent first, with an optional limit', async () => {
    const { workouts } = ctx.repos;
    await workouts.create({ startedAt: 1000, endedAt: 2000 });
    const latest = await workouts.create({ startedAt: 3000, endedAt: 4000 });
    const middle = await workouts.create({ startedAt: 2000, endedAt: 2500 });
    const deleted = await workouts.create({ startedAt: 5000, endedAt: 6000 });
    await workouts.softDelete(deleted.id);

    const recent = await workouts.listRecent();
    expect(recent.map((w) => w.startedAt)).toEqual([3000, 2000, 1000]);

    const limited = await workouts.listRecent(2);
    expect(limited.map((w) => w.id)).toEqual([latest.id, middle.id]);
  });

  it('finds the workout in progress', async () => {
    const { workouts } = ctx.repos;
    await workouts.create({ startedAt: 1000, endedAt: 2000 });
    await expect(workouts.getInProgress()).resolves.toBeUndefined();

    const active = await workouts.create({ startedAt: 3000 });
    await expect(workouts.getInProgress()).resolves.toEqual(active);
  });
});
