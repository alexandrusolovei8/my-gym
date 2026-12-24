import { act, fireEvent, render, screen } from '@testing-library/react';
import { RestTimerBar } from './RestTimerBar';
import { useRestTimerStore } from './restTimerStore';

const mockVibrate = () => {
  const vibrate = vi.fn();
  Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
  return vibrate;
};

describe('RestTimerBar', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useRestTimerStore.setState({ endsAt: null, finished: null, durationSeconds: 90 });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('counts down, vibrates and says so when the rest ends, then hides', () => {
    const vibrate = mockVibrate();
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
    expect(screen.getByRole('status')).toHaveTextContent('¡Descanso terminado!');
    expect(useRestTimerStore.getState().endsAt).toBeNull();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('still tells you when the app resumes well after the rest ended', () => {
    const vibrate = mockVibrate();
    useRestTimerStore.setState({ endsAt: Date.now() - 60_000 });

    render(<RestTimerBar />);

    expect(vibrate).toHaveBeenCalledOnce();
    expect(screen.getByRole('status')).toHaveTextContent('Descanso terminado hace 1:00');

    // It stays (and keeps counting) until dismissed.
    act(() => {
      vi.advanceTimersByTime(20_000);
    });
    expect(screen.getByRole('status')).toHaveTextContent('hace 1:20');
    fireEvent.click(screen.getByRole('button', { name: 'Cerrar aviso de descanso' }));
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('drops a timer from hours ago silently', () => {
    const vibrate = mockVibrate();
    useRestTimerStore.setState({ endsAt: Date.now() - 2 * 3_600_000 });

    render(<RestTimerBar />);

    expect(vibrate).not.toHaveBeenCalled();
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(useRestTimerStore.getState().endsAt).toBeNull();
  });

  it('shows the remaining share of the rest as a bar', () => {
    act(() => {
      useRestTimerStore.getState().start(100);
    });
    render(<RestTimerBar />);
    act(() => {
      vi.advanceTimersByTime(25_000);
    });
    expect(screen.getByTestId('rest-progress')).toHaveStyle({ transform: 'scaleX(0.75)' });
  });
});
