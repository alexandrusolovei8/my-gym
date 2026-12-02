import { groupSetsByExercise } from './groupSets';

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
