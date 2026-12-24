import { suggestNextSet } from './prefill';

const s = (weightKg: number, reps: number) => ({ weightKg, reps });

describe('suggestNextSet', () => {
  it('starts empty with no history', () => {
    expect(suggestNextSet([], [])).toEqual({ weightKg: 0, reps: 0 });
  });

  it('copies set N of the last session', () => {
    const last = [s(60, 8), s(62.5, 6), s(65, 4)];
    expect(suggestNextSet(last, [])).toEqual(s(60, 8));
    expect(suggestNextSet(last, [s(60, 8)])).toEqual(s(62.5, 6));
    expect(suggestNextSet(last, [s(60, 8), s(70, 5)])).toEqual(s(65, 4));
  });

  it('copies the previous set of today once the last session runs out', () => {
    expect(suggestNextSet([s(60, 8)], [s(60, 8), s(65, 6)])).toEqual(s(65, 6));
  });

  it('copies the previous set of today when there is no history', () => {
    expect(suggestNextSet([], [s(40, 12)])).toEqual(s(40, 12));
  });

  it('returns a new object, not a reference to the source', () => {
    const last = [s(60, 8)];
    const next = suggestNextSet(last, []);
    expect(next).not.toBe(last[0]);
  });
});

describe('planned set types', () => {
  const warmup = { weightKg: 30, reps: 10, type: 'warmup' as const };
  const lastSession = [warmup, { weightKg: 60, reps: 8, type: 'failure' as const }];

  it('repeats a warm-up in the same position', () => {
    expect(suggestNextSet(lastSession, [])).toEqual({ weightKg: 30, reps: 10, type: 'warmup' });
  });

  it('does not copy an effort type, nor a type from beyond the last session', () => {
    expect(suggestNextSet(lastSession, [warmup])).toEqual({ weightKg: 60, reps: 8 });
    expect(suggestNextSet([], [warmup])).toEqual({ weightKg: 30, reps: 10 });
  });
});
