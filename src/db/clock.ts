/** Returns the current time in epoch milliseconds. Injected so tests can control time. */
export type Clock = () => number;

/**
 * Creates a clock that never returns the same value twice: when called several
 * times within the same millisecond it moves forward by 1 ms. This keeps
 * `createdAt`/`updatedAt` strictly increasing, so ordering by them is stable
 * even when many rows are written in a loop.
 */
export function createMonotonicClock(now: () => number = Date.now): Clock {
  let last = 0;
  return () => {
    const current = now();
    last = current > last ? current : last + 1;
    return last;
  };
}

export const systemClock: Clock = createMonotonicClock();
