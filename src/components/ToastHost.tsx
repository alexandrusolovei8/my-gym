import { useEffect } from 'react';
import { useToastStore } from './toastStore';

const TOAST_DURATION_MS = 6000;

export function ToastHost() {
  const toast = useToastStore((state) => state.toast);
  const dismiss = useToastStore((state) => state.dismiss);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(dismiss, TOAST_DURATION_MS);
    return () => {
      window.clearTimeout(id);
    };
  }, [toast, dismiss]);

  return (
    <div aria-live="polite" className="px-3 pb-2 empty:hidden">
      {toast && (
        <div
          key={toast.id}
          role="status"
          className="mx-auto flex max-w-md items-center justify-between gap-3 rounded-xl bg-slate-100 px-4 py-2 text-slate-900 shadow-lg"
        >
          <span>{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              className="min-h-11 rounded-lg px-3 font-semibold text-emerald-700 hover:bg-slate-200 focus-visible:outline-2 focus-visible:outline-emerald-600"
              onClick={() => {
                toast.onAction?.();
                dismiss();
              }}
            >
              {toast.actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
