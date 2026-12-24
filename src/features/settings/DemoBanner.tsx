import { guard } from '@/components/guard';
import { useToastStore } from '@/components/toastStore';
import { strings } from '@/lib/strings';
import type { DemoData } from './useDemoData';

/** Always visible while sample data is loaded, with a one-tap way out. */
export function DemoBanner({ demo }: { demo: DemoData }) {
  const showToast = useToastStore((state) => state.show);
  if (!demo.loaded) return null;

  return (
    <aside
      aria-label={strings.demo.banner}
      className="border-t border-sky-500/40 bg-sky-950 text-sky-100"
    >
      <div className="mx-auto flex max-w-md items-center justify-between gap-2 px-3">
        <p className="text-sm font-medium">{strings.demo.banner}</p>
        <button
          type="button"
          className="min-h-11 shrink-0 rounded-lg px-2 text-sm font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-sky-300"
          onClick={() =>
            void guard(
              demo.remove().then(() => {
                showToast({ message: strings.demo.exited });
              }),
            )
          }
        >
          {strings.demo.exit}
        </button>
      </div>
    </aside>
  );
}
