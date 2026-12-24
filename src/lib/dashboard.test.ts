import { nextRoutine, workoutsThisWeek } from './dashboard';

const day = (date: number) => new Date(2026, 11, date, 18).getTime();

describe('workoutsThisWeek', () => {
  it('counts from Monday', () => {
    // 2026-12-07 is a Monday.
    expect(workoutsThisWeek([day(6), day(7), day(9)], day(10))).toBe(2);
  });
});

describe('nextRoutine', () => {
  const routines = [
    { id: 'push', createdAt: 1 },
    { id: 'pull', createdAt: 2 },
    { id: 'legs', createdAt: 3 },
  ];

  it('suggests one never trained before repeating', () => {
    const done = [
      { routineId: 'push', startedAt: day(1) },
      { routineId: 'pull', startedAt: day(3) },
      { startedAt: day(4) },
    ];
    expect(nextRoutine(routines, done)?.id).toBe('legs');
  });

  it('then the one trained longest ago', () => {
    const done = [
      { routineId: 'push', startedAt: day(1) },
      { routineId: 'pull', startedAt: day(3) },
      { routineId: 'legs', startedAt: day(5) },
      { routineId: 'push', startedAt: day(8) },
    ];
    expect(nextRoutine(routines, done)?.id).toBe('pull');
  });

  it('has nothing to suggest without routines', () => {
    const none: { id: string; createdAt: number }[] = [];

    expect(nextRoutine(none, [])).toBeUndefined();
  });
});
