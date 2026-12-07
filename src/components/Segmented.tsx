/** Row of mutually exclusive toggle buttons (e.g. metric or unit pickers). */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onChange,
  format,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  format: (value: T) => string;
}) {
  return (
    <div role="group" aria-label={label} className="flex rounded-xl bg-slate-900 p-1">
      {options.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={option === value}
          className={`min-h-11 flex-1 rounded-lg text-sm font-semibold focus-visible:outline-2 focus-visible:outline-emerald-400 ${option === value ? 'bg-slate-700 text-slate-100' : 'text-slate-400'}`}
          onClick={() => {
            onChange(option);
          }}
        >
          {format(option)}
        </button>
      ))}
    </div>
  );
}
