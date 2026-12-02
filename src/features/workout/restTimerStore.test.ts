import { useRestTimerStore } from './restTimerStore';

describe('useRestTimerStore', () => {
  beforeEach(() => {
    useRestTimerStore.setState({ endsAt: null, durationSeconds: 90 });
  });

  it('starts a timer storing its end time', () => {
    useRestTimerStore.getState().start(120, 1_000);
    expect(useRestTimerStore.getState()).toMatchObject({ endsAt: 121_000, durationSeconds: 120 });
  });

  it('adds and removes seconds, stopping when it would end in the past', () => {
    const { start, adjust } = useRestTimerStore.getState();
    start(30, 0);
    adjust(15, 0);
    expect(useRestTimerStore.getState().endsAt).toBe(45_000);
    adjust(-15, 40_000);
    expect(useRestTimerStore.getState().endsAt).toBeNull();
  });

  it('persists to localStorage so it survives a reload', () => {
    useRestTimerStore.getState().start(60, 5_000);
    const stored = localStorage.getItem('gymlog-rest-timer');
    expect(stored).toContain('"endsAt":65000');
  });

  it('stops', () => {
    useRestTimerStore.getState().start(60, 0);
    useRestTimerStore.getState().stop();
    expect(useRestTimerStore.getState().endsAt).toBeNull();
  });
});
