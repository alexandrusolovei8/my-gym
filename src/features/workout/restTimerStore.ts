import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { DEFAULT_REST_SECONDS } from '@/features/settings/defaults';

/** A rest that reached zero and has not been acknowledged yet. */
export interface FinishedRest {
  endedAt: number;
  /** Noticed well after it ended (screen off, app in the background). */
  late: boolean;
}

interface RestTimerState {
  /** Epoch ms when the rest ends, or `null` when no timer is running. */
  endsAt: number | null;
  /** Total length of the running rest, in seconds (for the progress bar). */
  durationSeconds: number;
  finished: FinishedRest | null;
  /** Starts a rest; 0 seconds means "no timer" and only clears the last one. */
  start: (seconds?: number, now?: number) => void;
  /** Adds (or with a negative value, removes) seconds to the running timer. */
  adjust: (deltaSeconds: number, now?: number) => void;
  /** The running timer reached zero. */
  complete: (late: boolean) => void;
  /** Cancels the timer and clears any "rest finished" notice. */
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
      finished: null,
      start: (seconds = DEFAULT_REST_SECONDS, now = Date.now()) => {
        if (seconds <= 0) {
          set({ endsAt: null, finished: null });
          return;
        }
        set({ endsAt: now + seconds * 1000, durationSeconds: seconds, finished: null });
      },
      adjust: (deltaSeconds, now = Date.now()) => {
        const { endsAt, durationSeconds } = get();
        if (endsAt === null) return;
        const next = endsAt + deltaSeconds * 1000;
        if (next <= now) {
          set({ endsAt: null });
          return;
        }
        set({
          endsAt: next,
          durationSeconds: Math.max(durationSeconds + deltaSeconds, (next - now) / 1000),
        });
      },
      complete: (late) => {
        const { endsAt } = get();
        if (endsAt !== null) set({ endsAt: null, finished: { endedAt: endsAt, late } });
      },
      stop: () => {
        set({ endsAt: null, finished: null });
      },
    }),
    {
      name: 'gymlog-rest-timer',
      partialize: ({ endsAt, durationSeconds }) => ({ endsAt, durationSeconds }),
    },
  ),
);
