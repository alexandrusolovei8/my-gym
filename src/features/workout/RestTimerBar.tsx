import { useEffect } from 'react';
import { REST_ADJUST_SECONDS } from '@/features/settings/defaults';
import { formatDuration } from '@/lib/format';
import { strings } from '@/lib/strings';
import { playBeep, vibrate } from './alerts';
import { useRestTimerStore } from './restTimerStore';
import { useNow } from './useNow';

/** Rests that ended longer ago than this (e.g. the app was closed) end silently. */
const ALERT_GRACE_MS = 5000;

export function RestTimerBar() {
  const endsAt = useRestTimerStore((state) => state.endsAt);
  const adjust = useRestTimerStore((state) => state.adjust);
  const stop = useRestTimerStore((state) => state.stop);
  const now = useNow(250, endsAt !== null);

  const remainingMs = endsAt === null ? 0 : endsAt - now;

  useEffect(() => {
    if (endsAt === null || remainingMs > 0) return;
    if (-remainingMs < ALERT_GRACE_MS) {
      vibrate();
      playBeep();
    }
    stop();
  }, [endsAt, remainingMs, stop]);

  if (endsAt === null || remainingMs <= 0) return null;

  const time = formatDuration(remainingMs + 999); // round up: show 0:01 until it really ends

  const smallButton =
    'flex h-11 min-w-11 items-center justify-center rounded-lg bg-slate-800 px-2 text-sm font-semibold text-slate-100 active:bg-slate-700 focus-visible:outline-2 focus-visible:outline-emerald-400';

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 pb-[env(safe-area-inset-bottom)] backdrop-blur">
      <div className="mx-auto flex max-w-md items-center gap-2 px-3 py-2">
        <p className="flex-1 text-slate-300" role="timer" aria-label={strings.rest.remaining(time)}>
          {strings.rest.label}{' '}
          <span className="text-2xl font-bold text-emerald-400 tabular-nums">{time}</span>
        </p>
        <button
          type="button"
          className={smallButton}
          aria-label={strings.rest.minus(REST_ADJUST_SECONDS)}
          onClick={() => {
            adjust(-REST_ADJUST_SECONDS);
          }}
        >
          −{REST_ADJUST_SECONDS}
        </button>
        <button
          type="button"
          className={smallButton}
          aria-label={strings.rest.plus(REST_ADJUST_SECONDS)}
          onClick={() => {
            adjust(REST_ADJUST_SECONDS);
          }}
        >
          +{REST_ADJUST_SECONDS}
        </button>
        <button type="button" className={smallButton} aria-label={strings.rest.skip} onClick={stop}>
          ⏭
        </button>
      </div>
    </div>
  );
}
