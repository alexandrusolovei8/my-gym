import { createMonotonicClock } from './clock';

describe('createMonotonicClock', () => {
  it('returns strictly increasing values even when time does not move', () => {
    const clock = createMonotonicClock(() => 1000);
    expect([clock(), clock(), clock()]).toEqual([1000, 1001, 1002]);
  });

  it('follows the real time when it moves ahead', () => {
    let now = 1000;
    const clock = createMonotonicClock(() => now);
    clock();
    now = 5000;
    expect(clock()).toBe(5000);
  });
});
