import { groupSetsByExercise, moveId } from './groupSets';

describe('groupSetsByExercise', () => {
  it('orders exercises by when they were added and sets by order', () => {
    const groups = groupSetsByExercise([
      { id: 'b2', exerciseId: 'b', order: 2, createdAt: 50 },
      { id: 'a1', exerciseId: 'a', order: 1, createdAt: 10 },
      { id: 'b1', exerciseId: 'b', order: 1, createdAt: 20 },
      { id: 'a2', exerciseId: 'a', order: 2, createdAt: 60 },
    ]);

    expect(groups.map((g) => [g.exerciseId, g.sets.map((s) => s.id)])).toEqual([
      ['a', ['a1', 'a2']],
      ['b', ['b1', 'b2']],
    ]);
  });

  it('returns an empty list for no sets', () => {
    expect(groupSetsByExercise([])).toEqual([]);
  });
});

describe('manual exercise order', () => {
  const sets = [
    { id: 'a1', exerciseId: 'a', order: 0, createdAt: 10 },
    { id: 'b1', exerciseId: 'b', order: 0, createdAt: 20 },
    { id: 'c1', exerciseId: 'c', order: 0, createdAt: 30 },
    { id: 'd1', exerciseId: 'd', order: 0, createdAt: 40 },
  ];

  it('follows the saved order, then adds new exercises by when they were added', () => {
    const groups = groupSetsByExercise(sets, ['c', 'a', 'ghost']);
    expect(groups.map((g) => g.exerciseId)).toEqual(['c', 'a', 'b', 'd']);
  });

  it('moves an id up or down, ignoring the edges', () => {
    expect(moveId(['a', 'b', 'c'], 'b', -1)).toEqual(['b', 'a', 'c']);
    expect(moveId(['a', 'b', 'c'], 'b', 1)).toEqual(['a', 'c', 'b']);
    expect(moveId(['a', 'b', 'c'], 'a', -1)).toEqual(['a', 'b', 'c']);
    expect(moveId(['a', 'b', 'c'], 'c', 1)).toEqual(['a', 'b', 'c']);
    expect(moveId(['a', 'b'], 'x', 1)).toEqual(['a', 'b']);
  });
});
