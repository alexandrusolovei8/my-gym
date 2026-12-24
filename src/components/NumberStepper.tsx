import { useState } from 'react';
import { parseDecimal } from '@/lib/format';
import { roundTo2, stepValue } from '@/lib/math';
import { strings } from '@/lib/strings';

interface NumberStepperProps {
  value: number;
  /** Called with an absolute value when the number is typed. */
  onChange: (value: number) => void;
  /** Called with ±step when a button is pressed. Defaults to `onChange(value ± step)`. */
  onStep?: (delta: number) => void;
  step: number;
  /** Accessible name of the value, e.g. "Peso de la serie 1 en kg". */
  label: string;
  /** Visible unit shown after the number, e.g. "kg". */
  suffix?: string;
  min?: number;
  /** Allow decimals when typing (weights) or only integers (reps). */
  decimal?: boolean;
  format?: (value: number) => string;
}

/**
 * Big −/+ buttons around a number that can also be typed with the numeric keypad.
 * The value is committed on blur or Enter.
 */
export function NumberStepper({
  value,
  onChange,
  onStep,
  step,
  label,
  suffix,
  min = 0,
  decimal = false,
  format = String,
}: NumberStepperProps) {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) return;
    const parsed = parseDecimal(draft);
    setDraft(null);
    if (parsed === undefined) return;
    const next = Math.max(min, decimal ? roundTo2(parsed) : Math.round(parsed));
    if (next !== value) onChange(next);
  };

  const buttonClass =
    'flex h-11 w-12 shrink-0 items-center justify-center rounded-lg bg-slate-800 text-2xl leading-none text-slate-100 active:bg-slate-700 focus-visible:outline-2 focus-visible:outline-emerald-400 disabled:opacity-40';

  return (
    <div className="flex min-w-0 items-center gap-1">
      <button
        type="button"
        className={buttonClass}
        aria-label={strings.stepper.decrease(label)}
        disabled={value <= min}
        onClick={() => {
          if (onStep) onStep(-step);
          else onChange(stepValue(value, -step, min));
        }}
      >
        −
      </button>
      <div className="flex min-w-0 flex-1 items-baseline justify-center gap-1">
        <input
          className={`min-h-11 w-full min-w-0 bg-transparent text-lg font-semibold text-slate-100 tabular-nums focus:rounded-md focus:bg-slate-800 focus:outline-2 focus:outline-emerald-400 ${suffix ? 'text-right' : 'text-center'}`}
          aria-label={label}
          inputMode={decimal ? 'decimal' : 'numeric'}
          enterKeyHint="done"
          value={draft ?? format(value)}
          onFocus={(event) => {
            setDraft(format(value));
            event.currentTarget.select();
          }}
          onChange={(event) => {
            setDraft(event.target.value);
          }}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === 'Enter') event.currentTarget.blur();
          }}
        />
        {suffix && (
          <span className="w-full min-w-0 text-left text-xs font-medium text-slate-400">
            {suffix}
          </span>
        )}
      </div>
      <button
        type="button"
        className={buttonClass}
        aria-label={strings.stepper.increase(label)}
        onClick={() => {
          if (onStep) onStep(step);
          else onChange(stepValue(value, step, min));
        }}
      >
        +
      </button>
    </div>
  );
}
