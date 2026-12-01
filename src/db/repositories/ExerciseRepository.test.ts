import { createTestDb } from '@/tests/db';

describe('ExerciseRepository.search', () => {
  let ctx: ReturnType<typeof createTestDb>;

  beforeEach(async () => {
    ctx = createTestDb();
    const { exercises } = ctx.repos;
    await exercises.create({
      name: 'Press de banca',
      muscleGroup: 'chest',
      equipment: 'barbell',
      isCustom: false,
    });
    await exercises.create({
      name: 'Aperturas con mancuernas',
      muscleGroup: 'chest',
      equipment: 'dumbbell',
      isCustom: false,
    });
    await exercises.create({
      name: 'Curl de bíceps',
      muscleGroup: 'biceps',
      equipment: 'dumbbell',
      isCustom: false,
    });
    await exercises.create({
      name: 'Mi press raro',
      muscleGroup: 'shoulders',
      equipment: 'machine',
      isCustom: true,
    });
  });

  afterEach(async () => {
    await ctx.dispose();
  });

  const names = async (filters: Parameters<typeof ctx.repos.exercises.search>[0]) =>
    (await ctx.repos.exercises.search(filters)).map((e) => e.name);

  it('returns every active exercise sorted by name without filters', async () => {
    expect(await names({})).toEqual([
      'Aperturas con mancuernas',
      'Curl de bíceps',
      'Mi press raro',
      'Press de banca',
    ]);
  });

  it('matches part of the name ignoring case and accents', async () => {
    expect(await names({ query: 'PRESS' })).toEqual(['Mi press raro', 'Press de banca']);
    expect(await names({ query: 'biceps' })).toEqual(['Curl de bíceps']);
  });

  it('filters by muscle group, equipment and custom flag', async () => {
    expect(await names({ muscleGroup: 'chest' })).toEqual([
      'Aperturas con mancuernas',
      'Press de banca',
    ]);
    expect(await names({ equipment: 'dumbbell' })).toEqual([
      'Aperturas con mancuernas',
      'Curl de bíceps',
    ]);
    expect(await names({ isCustom: true })).toEqual(['Mi press raro']);
    expect(await names({ muscleGroup: 'chest', equipment: 'barbell', query: 'banca' })).toEqual([
      'Press de banca',
    ]);
  });

  it('excludes soft-deleted exercises', async () => {
    const [custom] = await ctx.repos.exercises.search({ isCustom: true });
    if (!custom) throw new Error('expected a custom exercise');
    await ctx.repos.exercises.softDelete(custom.id);

    expect(await names({ query: 'press' })).toEqual(['Press de banca']);
  });
});
