import { act, render, screen } from '@testing-library/react';
import { RestTimerBar } from './RestTimerBar';
import { useRestTimerStore } from './restTimerStore';

describe('RestTimerBar', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useRestTimerStore.setState({ endsAt: null });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts down and vibrates when the rest ends', () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });

    act(() => {
      useRestTimerStore.getState().start(2);
    });
    render(<RestTimerBar />);
    expect(screen.getByRole('timer')).toHaveTextContent('0:02');

    act(() => {
      vi.advanceTimersByTime(2500);
    });

    expect(vibrate).toHaveBeenCalledOnce();
    expect(screen.queryByRole('timer')).not.toBeInTheDocument();
    expect(useRestTimerStore.getState().endsAt).toBeNull();
  });

  it('ends silently when it finished long ago (e.g. the app was closed)', () => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    useRestTimerStore.setState({ endsAt: Date.now() - 60_000 });

    render(<RestTimerBar />);

    expect(vibrate).not.toHaveBeenCalled();
    expect(useRestTimerStore.getState().endsAt).toBeNull();
  });
});
