import { useEffect } from 'react';
import { CloseIcon, SkipIcon, TimerIcon } from '@/components/icons';
import { REST_ADJUST_SECONDS } from '@/features/settings/defaults';
import { formatDuration } from '@/lib/format';
import { strings } from '@/lib/strings';
import { playBeep, vibrate } from './alerts';
import { useRestTimerStore } from './restTimerStore';
import { useNow } from './useNow';

/** Noticed this long after zero, the notice says how long ago the rest ended. */
const LATE_AFTER_MS = 5000;
/** Older than this, the workout has moved on: the timer is dropped silently. */
const STALE_AFTER_MS = 60 * 60 * 1000;
/** How long the "rest finished" notice stays when it was on time. */
const DONE_NOTICE_MS = 5000;

const smallButton =
  'flex h-11 min-w-11 items-center justify-center rounded-lg bg-slate-800 px-2 text-sm font-semibold text-slate-100 active:bg-slate-700 focus-visible:outline-2 focus-visible:outline-emerald-400';

export function RestTimerBar() {
  const endsAt = useRestTimerStore((state) => state.endsAt);
  const durationSeconds = useRestTimerStore((state) => state.durationSeconds);
  const finished = useRestTimerStore((state) => state.finished);
  const adjust = useRestTimerStore((state) => state.adjust);
  const complete = useRestTimerStore((state) => state.complete);
  const stop = useRestTimerStore((state) => state.stop);
  const now = useNow(250, endsAt !== null || finished?.late === true);

  const remainingMs = endsAt === null ? 0 : endsAt - now;

  useEffect(() => {
    if (endsAt === null || remainingMs > 0) return;
    const overdueMs = -remainingMs;
    if (overdueMs > STALE_AFTER_MS) {
      stop();
      return;
    }
    vibrate();
    playBeep();
    complete(overdueMs >= LATE_AFTER_MS);
  }, [endsAt, remainingMs, complete, stop]);

  // An on-time notice clears itself; a late one waits to be seen.
  useEffect(() => {
    if (!finished || finished.late) return;
    const id = window.setTimeout(stop, DONE_NOTICE_MS);
    return () => {
      window.clearTimeout(id);
    };
  }, [finished, stop]);

  if (endsAt === null) {
    if (!finished) return null;
    return (
      <div className="border-t border-emerald-500/40 bg-emerald-950">
        <div className="mx-auto flex max-w-md items-center gap-2 px-3 py-2">
          <TimerIcon className="shrink-0 text-emerald-400" />
          <p role="status" className="flex-1 font-semibold text-emerald-100">
            {finished.late
              ? strings.rest.doneLate(formatDuration(now - finished.endedAt))
              : strings.rest.done}
          </p>
          <button
            type="button"
            className={smallButton}
            aria-label={strings.rest.dismiss}
            onClick={stop}
          >
            <CloseIcon />
          </button>
        </div>
      </div>
    );
  }

  if (remainingMs <= 0) return null;

  const time = formatDuration(remainingMs + 999); // round up: show 0:01 until it really ends
  const fraction = Math.min(1, remainingMs / (durationSeconds * 1000));

  return (
    <div className="border-t border-slate-800 bg-slate-950/95 backdrop-blur">
      <div aria-hidden="true" className="h-1 bg-slate-800">
        <div
          data-testid="rest-progress"
          className="h-full origin-left bg-emerald-400 transition-transform duration-200 ease-linear"
          style={{ transform: `scaleX(${String(fraction)})` }}
        />
      </div>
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
          <SkipIcon />
        </button>
      </div>
    </div>
  );
}
