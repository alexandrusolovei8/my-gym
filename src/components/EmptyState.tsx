import type { ReactNode } from 'react';

/** What an empty screen is for, with the actions that fill it. */
export function EmptyState({
  icon,
  text,
  children,
}: {
  icon: ReactNode;
  text: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-8 text-center">
      <span className="flex size-16 items-center justify-center rounded-full bg-slate-900 text-emerald-400">
        {icon}
      </span>
      <p className="text-slate-400">{text}</p>
      {children && <div className="flex w-full flex-col gap-2">{children}</div>}
    </div>
  );
}
