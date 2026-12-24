import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { strings } from '@/lib/strings';
import { ArrowLeftIcon } from './icons';

interface PageHeaderProps {
  title: string;
  /** Shows a back arrow linking here. */
  backTo?: string;
  /** Buttons on the right. */
  actions?: ReactNode;
}

export function PageHeader({ title, backTo, actions }: PageHeaderProps) {
  return (
    <header className="sticky top-0 z-30 flex min-h-14 items-center gap-2 border-b border-slate-800 bg-slate-950/95 px-3 pt-[calc(0.5rem+env(safe-area-inset-top))] pb-2 backdrop-blur">
      {backTo && (
        <Link
          to={backTo}
          aria-label={strings.common.back}
          className="flex size-11 shrink-0 items-center justify-center rounded-lg text-2xl text-slate-300 hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-emerald-400"
        >
          <ArrowLeftIcon />
        </Link>
      )}
      <h1 className="min-w-0 flex-1 truncate text-xl font-semibold text-slate-100">{title}</h1>
      {actions}
    </header>
  );
}
