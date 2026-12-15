import { useCallback, useState } from 'react';
import { useToastStore } from '@/components/toastStore';
import type { Routine } from '@/db/types';
import { strings } from '@/lib/strings';
import { routineActions } from './routineActions';

/**
 * Two-step delete: `request` opens the confirmation, `confirm` soft-deletes the
 * routine and shows an undo toast. Workouts already logged with it are untouched.
 */
export function useDeleteRoutine(onDeleted?: () => void | Promise<void>) {
  const [pending, setPending] = useState<Routine | null>(null);
  const showToast = useToastStore((state) => state.show);

  const cancel = useCallback(() => {
    setPending(null);
  }, []);

  const confirm = useCallback(async () => {
    if (!pending) return;
    setPending(null);
    await routineActions.deleteRoutine(pending.id);
    await onDeleted?.();
    showToast({
      message: strings.routines.deleted(pending.name),
      actionLabel: strings.toast.undo,
      onAction: () => void routineActions.restoreRoutine(pending.id),
    });
  }, [pending, onDeleted, showToast]);

  return { pending, request: setPending, cancel, confirm };
}
