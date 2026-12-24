import { useId } from 'react';
import { formatDuration } from '@/lib/format';
import { strings } from '@/lib/strings';

const REST_OPTIONS = [0, 30, 45, 60, 75, 90, 105, 120, 150, 180, 240, 300];
const DEFAULT_VALUE = 'default';

const optionLabel = (seconds: number) =>
  seconds === 0 ? strings.rest.none : formatDuration(seconds * 1000);

interface RestSelectProps {
  label: string;
  /** Seconds; `undefined` follows `fallback` (only when a fallback is given). */
  value: number | undefined;
  onChange: (seconds: number | undefined) => void;
  /** Adds a "use the default" option showing this value. */
  fallback?: number;
}

/** Native select of rest durations (global default or per exercise). */
export function RestSelect({ label, value, onChange, fallback }: RestSelectProps) {
  const id = useId();
  const options =
    value === undefined || REST_OPTIONS.includes(value)
      ? REST_OPTIONS
      : [...REST_OPTIONS, value].sort((a, b) => a - b);

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-slate-300">
        {label}
      </label>
      <select
        id={id}
        className="min-h-11 rounded-xl bg-slate-800 px-3 text-base text-slate-100 focus:outline-2 focus:outline-emerald-400"
        value={value === undefined ? DEFAULT_VALUE : String(value)}
        onChange={(event) => {
          const next = event.target.value;
          onChange(next === DEFAULT_VALUE ? undefined : Number(next));
        }}
      >
        {fallback !== undefined && (
          <option value={DEFAULT_VALUE}>{strings.rest.defaultOption(optionLabel(fallback))}</option>
        )}
        {options.map((seconds) => (
          <option key={seconds} value={seconds}>
            {optionLabel(seconds)}
          </option>
        ))}
      </select>
    </div>
  );
}
