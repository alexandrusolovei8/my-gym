import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_REST_SECONDS } from '@/features/settings/defaults';

interface RestTimerState {
  /** Epoch ms when the rest ends, or `null` when no timer is running. */
  endsAt: number | null;
  /** Length of the last started rest, in seconds. */
  durationSeconds: number;
  start: (seconds?: number, now?: number) => void;
  /** Adds (or with a negative value, removes) seconds to the running timer. */
  adjust: (deltaSeconds: number, now?: number) => void;
  stop: () => void;
}

/**
 * Rest timer. It stores the end time instead of the seconds left, so it keeps
 * counting correctly across reloads and while the screen is off.
 */
export const useRestTimerStore = create<RestTimerState>()(
  persist(
    (set, get) => ({
      endsAt: null,
      durationSeconds: DEFAULT_REST_SECONDS,
      start: (seconds = DEFAULT_REST_SECONDS, now = Date.now()) => {
        set({ endsAt: now + seconds * 1000, durationSeconds: seconds });
      },
      adjust: (deltaSeconds, now = Date.now()) => {
        const { endsAt } = get();
        if (endsAt === null) return;
        const next = endsAt + deltaSeconds * 1000;
        set({ endsAt: next <= now ? null : next });
      },
      stop: () => {
        set({ endsAt: null });
      },
    }),
    { name: 'gymlog-rest-timer' },
  ),
);
