import { usePreferencesStore } from './preferencesStore';

/** Loads a stored state the way the next app start would. */
async function reopenWith(state: Record<string, unknown>) {
  localStorage.setItem('gymlog-preferences', JSON.stringify({ state, version: 1 }));
  await usePreferencesStore.persist.rehydrate();
  return usePreferencesStore.getState();
}

describe('preferences', () => {
  beforeEach(() => {
    usePreferencesStore.setState({ weightUnit: 'kg', restSeconds: 90, csvFormat: 'excel-es' });
  });

  it('keeps the rest duration and CSV format between visits', async () => {
    const state = await reopenWith({ restSeconds: 150, csvFormat: 'standard' });

    expect(state).toMatchObject({ restSeconds: 150, csvFormat: 'standard', weightUnit: 'kg' });
  });

  it('accepts 0 as "no rest timer"', async () => {
    expect((await reopenWith({ restSeconds: 0 })).restSeconds).toBe(0);
  });

  it('ignores stored values it does not understand', async () => {
    const state = await reopenWith({ restSeconds: -5, csvFormat: 'pdf', weightUnit: 'stone' });

    expect(state).toMatchObject({ restSeconds: 90, csvFormat: 'excel-es', weightUnit: 'kg' });
  });
});
