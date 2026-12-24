import { renderHook, waitFor } from '@testing-library/react';
import { useWakeLock } from './useWakeLock';

function stubWakeLock() {
  const release = vi.fn(() => Promise.resolve());
  const request = vi.fn(() => Promise.resolve({ released: false, release }));
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });
  return { request, release };
}

describe('useWakeLock', () => {
  afterEach(() => {
    Reflect.deleteProperty(navigator, 'wakeLock');
  });

  it('keeps the screen on while active and releases it afterwards', async () => {
    const { request, release } = stubWakeLock();
    const { rerender } = renderHook(
      ({ active }) => {
        useWakeLock(active);
      },
      { initialProps: { active: true } },
    );
    await waitFor(() => {
      expect(request).toHaveBeenCalledWith('screen');
    });

    rerender({ active: false });
    await waitFor(() => {
      expect(release).toHaveBeenCalled();
    });
  });

  it('does nothing while inactive', () => {
    const { request } = stubWakeLock();
    renderHook(() => {
      useWakeLock(false);
    });

    expect(request).not.toHaveBeenCalled();
  });

  it('works without the API or when the browser refuses', () => {
    expect(() =>
      renderHook(() => {
        useWakeLock(true);
      }),
    ).not.toThrow();

    const request = vi.fn(() => Promise.reject(new Error('NotAllowedError')));
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });
    renderHook(() => {
      useWakeLock(true);
    });
    expect(request).toHaveBeenCalled();
  });
});
