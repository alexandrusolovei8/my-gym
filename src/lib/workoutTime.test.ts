import { activeDurationMs, isPaused, totalPausedMs } from './workoutTime';

const MIN = 60_000;

describe('workout time', () => {
  it('counts from the start while running', () => {
    expect(activeDurationMs({ startedAt: 0 }, 30 * MIN)).toBe(30 * MIN);
    expect(isPaused({ startedAt: 0 })).toBe(false);
  });

  it('freezes while paused', () => {
    const paused = { startedAt: 0, pausedAt: 20 * MIN };
    expect(isPaused(paused)).toBe(true);
    expect(activeDurationMs(paused, 25 * MIN)).toBe(20 * MIN);
    expect(activeDurationMs(paused, 90 * MIN)).toBe(20 * MIN);
    expect(totalPausedMs(paused, 25 * MIN)).toBe(5 * MIN);
  });

  it('subtracts finished pauses after resuming', () => {
    const resumed = { startedAt: 0, pausedMs: 10 * MIN };
    expect(activeDurationMs(resumed, 70 * MIN)).toBe(60 * MIN);
  });

  it('uses the end time of a finished workout', () => {
    const finished = { startedAt: 0, endedAt: 80 * MIN, pausedMs: 15 * MIN };
    expect(activeDurationMs(finished, 999 * MIN)).toBe(65 * MIN);
    expect(isPaused({ ...finished, pausedAt: 70 * MIN })).toBe(false);
  });

  it('never goes negative', () => {
    expect(activeDurationMs({ startedAt: 100, pausedMs: 500 }, 200)).toBe(0);
  });
});
