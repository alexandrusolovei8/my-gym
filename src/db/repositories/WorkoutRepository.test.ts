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

describe('WorkoutRepository.listFinished and pause', () => {
  it('returns only finished, active workouts, most recent first', async () => {
    const ctx = createTestDb();
    const { workouts } = ctx.repos;
    const old = await workouts.create({ startedAt: 1000, endedAt: 2000 });
    const recent = await workouts.create({ startedAt: 3000, endedAt: 4000 });
    await workouts.create({ startedAt: 5000 });
    const deleted = await workouts.create({ startedAt: 6000, endedAt: 7000 });
    await workouts.softDelete(deleted.id);

    const finished = await workouts.listFinished();
    expect(finished.map((w) => w.id)).toEqual([recent.id, old.id]);
    await ctx.dispose();
  });

  it('pauses and resumes, accumulating the paused time', async () => {
    const ctx = createTestDb();
    const { workouts } = ctx.repos;
    const workout = await workouts.create({ startedAt: 0 });

    const paused = await workouts.pause(workout.id, 10_000);
    expect(paused.pausedAt).toBe(10_000);
    // Pausing twice keeps the first start of the pause.
    expect((await workouts.pause(workout.id, 12_000)).pausedAt).toBe(10_000);

    const resumed = await workouts.resume(workout.id, 25_000);
    expect(resumed).not.toHaveProperty('pausedAt');
    expect(resumed.pausedMs).toBe(15_000);

    await workouts.pause(workout.id, 40_000);
    expect((await workouts.resume(workout.id, 45_000)).pausedMs).toBe(20_000);
    // Resuming a running workout changes nothing.
    expect((await workouts.resume(workout.id, 50_000)).pausedMs).toBe(20_000);
    await ctx.dispose();
  });
});
