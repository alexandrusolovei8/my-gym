import { NavLink } from 'react-router-dom';
import { strings } from '@/lib/strings';
import { ChartIcon, HistoryIcon, HomeIcon, ListIcon } from './icons';

const TABS = [
  { to: '/', label: strings.tabs.home, Icon: HomeIcon, end: true },
  { to: '/history', label: strings.tabs.history, Icon: HistoryIcon, end: false },
  { to: '/progress', label: strings.tabs.progress, Icon: ChartIcon, end: false },
  { to: '/routines', label: strings.tabs.routines, Icon: ListIcon, end: false },
] as const;

export function TabBar() {
  return (
    <nav aria-label={strings.tabs.label} className="border-t border-slate-800 bg-slate-950/95">
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {TABS.map(({ to, label, Icon, end }) => (
          <li key={to}>
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex min-h-14 flex-col items-center justify-center gap-0.5 text-xs font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-emerald-400 ${isActive ? 'text-emerald-400' : 'text-slate-400 hover:text-slate-200'}`
              }
            >
              <Icon />
              {label}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
