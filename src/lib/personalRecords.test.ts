import {
  currentRecords,
  findRecordEvents,
  liveRecords,
  type PerformedSet,
} from './personalRecords';

let nextId = 0;
const set = (
  workoutId: string,
  performedAt: number,
  weightKg: number,
  reps: number,
  overrides: Partial<PerformedSet> = {},
): PerformedSet => ({
  id: `s${String(nextId++)}`,
  exerciseId: 'bench',
  workoutId,
  order: nextId,
  weightKg,
  reps,
  type: 'normal',
  completed: true,
  performedAt,
  ...overrides,
});

describe('findRecordEvents', () => {
  it('treats the first session as a baseline and records later improvements', () => {
    const events = findRecordEvents([
      set('w1', 1, 60, 8),
      set('w2', 2, 62.5, 8), // weight, 1RM and volume record
      set('w3', 3, 60, 12), // volume (720) and 1RM (84) record, not weight
    ]);

    expect(events.map((e) => [e.workoutId, e.kind, e.value, e.previous])).toEqual([
      ['w2', 'weight', 62.5, 60],
      ['w2', 'oneRepMax', 79.17, 76],
      ['w2', 'setVolume', 500, 480],
      ['w3', 'oneRepMax', 84, 79.17],
      ['w3', 'setVolume', 720, 500],
    ]);
  });

  it('gives at most one record per kind per workout (its best set)', () => {
    const events = findRecordEvents([
      set('w1', 1, 60, 5),
      set('w2', 2, 65, 5),
      set('w2', 2, 70, 5),
    ]);
    const weight = events.filter((e) => e.kind === 'weight');
    expect(weight).toHaveLength(1);
    expect(weight[0]?.value).toBe(70);
  });

  it('ignores warm-ups, incomplete sets and ties', () => {
    const events = findRecordEvents([
      set('w1', 1, 60, 5),
      set('w2', 2, 100, 5, { type: 'warmup' }),
      set('w3', 3, 100, 5, { completed: false }),
      set('w4', 4, 60, 5),
    ]);
    expect(events).toEqual([]);
  });

  it('keeps exercises independent', () => {
    const events = findRecordEvents([
      set('w1', 1, 60, 5),
      set('w1', 1, 100, 5, { exerciseId: 'squat' }),
      set('w2', 2, 90, 5, { exerciseId: 'squat' }),
    ]);
    expect(events).toEqual([]);
  });
});

describe('currentRecords', () => {
  it('returns the all-time best per kind', () => {
    const records = currentRecords([set('w1', 1, 100, 3), set('w2', 2, 80, 10)]);
    expect(records.weight?.value).toBe(100);
    expect(records.oneRepMax?.value).toBe(110); // 100 × 3 beats 80 × 10 (106.67)
    expect(records.setVolume?.value).toBe(800);
  });

  it('is empty with no eligible sets', () => {
    expect(currentRecords([set('w1', 1, 0, 0)])).toEqual({});
  });
});

describe('liveRecords', () => {
  it('marks today’s best set when it beats previous workouts', () => {
    const before = [set('w1', 1, 60, 8)];
    const first = set('w2', 2, 62.5, 5);
    const second = set('w2', 2, 60, 10);
    const result = liveRecords(before, [first, second]);

    expect(result.get(first.id)).toEqual(['weight']);
    expect(result.get(second.id)).toEqual(['oneRepMax', 'setVolume']);
  });

  it('does not celebrate the first time an exercise is done', () => {
    expect(liveRecords([], [set('w1', 1, 100, 5)]).size).toBe(0);
  });

  it('ignores incomplete sets', () => {
    const result = liveRecords([set('w1', 1, 60, 8)], [set('w2', 2, 100, 8, { completed: false })]);
    expect(result.size).toBe(0);
  });
});

describe('bodyweight and timed records', () => {
  it('records repetitions for bodyweight sets instead of a 0 kg lift', () => {
    const sets = [set('w1', 1, 0, 6), set('w2', 2, 0, 8)];

    expect(findRecordEvents(sets).map((e) => [e.kind, e.value, e.previous])).toEqual([
      ['reps', 8, 6],
    ]);
    expect(Object.keys(currentRecords(sets))).toEqual(['reps']);
  });

  it('records the longest hold of a timed exercise', () => {
    const sets = [set('w1', 1, 0, 45, { timed: true }), set('w2', 2, 0, 60, { timed: true })];

    expect(findRecordEvents(sets).map((e) => [e.kind, e.value, e.previous])).toEqual([
      ['duration', 60, 45],
    ]);
  });

  it('never lets a warm-up set a record', () => {
    const sets = [set('w1', 1, 60, 8), set('w2', 2, 100, 8, { type: 'warmup' })];

    expect(findRecordEvents(sets)).toEqual([]);
    expect(currentRecords(sets).weight?.value).toBe(60);
    expect(liveRecords(sets.slice(0, 1), sets.slice(1)).size).toBe(0);
  });
});
