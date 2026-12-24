import type { RoutineItem } from '@/db/types';
import {
  appendItem,
  insertItem,
  itemsFromWorkout,
  minRepsFromTarget,
  moveItem,
  replaceItem,
  normalizeOrder,
  removeItem,
  repRange,
  updateItemTargets,
} from './routineItems';

const item = (exerciseId: string, order: number): RoutineItem => ({
  exerciseId,
  order,
  targetSets: 3,
});
const ids = (items: RoutineItem[]) => items.map((i) => `${i.exerciseId}${String(i.order)}`);

describe('routine items', () => {
  const items = [item('b', 5), item('a', 1), item('c', 9)];

  it('normalizes order', () => {
    expect(ids(normalizeOrder(items))).toEqual(['a0', 'b1', 'c2']);
  });

  it('appends new exercises once', () => {
    expect(ids(appendItem(items, 'd'))).toEqual(['a0', 'b1', 'c2', 'd3']);
    expect(ids(appendItem(items, 'a'))).toEqual(['a0', 'b1', 'c2']);
    expect(appendItem([], 'x')[0]).toEqual({ exerciseId: 'x', order: 0, targetSets: 3 });
  });

  it('removes and renumbers', () => {
    expect(ids(removeItem(items, 'b'))).toEqual(['a0', 'c1']);
  });

  it('moves up and down, ignoring the edges', () => {
    expect(ids(moveItem(items, 'c', -1))).toEqual(['a0', 'c1', 'b2']);
    expect(ids(moveItem(items, 'a', 1))).toEqual(['b0', 'a1', 'c2']);
    expect(ids(moveItem(items, 'a', -1))).toEqual(['a0', 'b1', 'c2']);
    expect(ids(moveItem(items, 'c', 1))).toEqual(['a0', 'b1', 'c2']);
    expect(ids(moveItem(items, 'missing', 1))).toEqual(['a0', 'b1', 'c2']);
  });

  it('updates targets, clamping sets and clearing empty reps', () => {
    const withReps = updateItemTargets(items, 'a', { targetSets: 0, targetReps: ' 8-12 ' });
    expect(withReps[0]).toEqual({ exerciseId: 'a', order: 0, targetSets: 1, targetReps: '8-12' });

    const cleared = updateItemTargets(withReps, 'a', { targetReps: '' });
    expect(cleared[0]).not.toHaveProperty('targetReps');
  });
});

describe('repRange', () => {
  it('collapses equal values and builds ranges', () => {
    expect(repRange([])).toBeUndefined();
    expect(repRange([8, 8])).toBe('8');
    expect(repRange([10, 6, 8])).toBe('6-10');
  });
});

describe('itemsFromWorkout', () => {
  it('creates one item per exercise with sets done and completed rep range', () => {
    const items = itemsFromWorkout([
      {
        exerciseId: 'bench',
        sets: [
          { reps: 8, completed: true },
          { reps: 6, completed: true },
          { reps: 12, completed: false },
        ],
      },
      { exerciseId: 'row', sets: [{ reps: 10, completed: false }] },
    ]);

    expect(items).toEqual([
      { exerciseId: 'bench', order: 0, targetSets: 3, targetReps: '6-8' },
      { exerciseId: 'row', order: 1, targetSets: 1 },
    ]);
  });
});

describe('minRepsFromTarget', () => {
  it('takes the first number of the target', () => {
    expect(minRepsFromTarget('8-12')).toBe(8);
    expect(minRepsFromTarget('10')).toBe(10);
    expect(minRepsFromTarget('AMRAP')).toBeUndefined();
    expect(minRepsFromTarget(undefined)).toBeUndefined();
  });
});

describe('replaceItem', () => {
  const items = [
    { exerciseId: 'a', order: 0, targetSets: 3, targetReps: '8-12' },
    { exerciseId: 'b', order: 1 },
  ];

  it('swaps the exercise keeping its place and targets', () => {
    expect(replaceItem(items, 'a', 'c')).toEqual([
      { exerciseId: 'c', order: 0, targetSets: 3, targetReps: '8-12' },
      { exerciseId: 'b', order: 1 },
    ]);
  });

  it('just removes the old one when the new one is already there', () => {
    expect(replaceItem(items, 'a', 'b')).toEqual([{ exerciseId: 'b', order: 0 }]);
  });
});

describe('insertItem', () => {
  const items = [
    { exerciseId: 'a', order: 0, targetSets: 3 },
    { exerciseId: 'c', order: 1, targetSets: 3 },
  ];

  it('puts a removed item back where it was', () => {
    const restored = insertItem(items, { exerciseId: 'b', order: 1, targetSets: 4 });

    expect(restored.map((item) => [item.exerciseId, item.order])).toEqual([
      ['a', 0],
      ['b', 1],
      ['c', 2],
    ]);
  });

  it('ignores an exercise that is already there', () => {
    expect(insertItem(items, { exerciseId: 'a', order: 1 })).toEqual(items);
  });
});
