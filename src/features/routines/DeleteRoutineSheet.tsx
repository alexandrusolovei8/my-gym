import { Button } from '@/components/Button';
import { BottomSheet } from '@/components/BottomSheet';
import type { Routine } from '@/db/types';
import { strings } from '@/lib/strings';

interface DeleteRoutineSheetProps {
  /** Routine waiting for confirmation, or `null` when the sheet is closed. */
  routine: Pick<Routine, 'name'> | null;
  onConfirm: () => void;
  onClose: () => void;
}

/** Asks before deleting a routine and makes clear that past workouts are kept. */
export function DeleteRoutineSheet({ routine, onConfirm, onClose }: DeleteRoutineSheetProps) {
  return (
    <BottomSheet
      open={routine !== null}
      title={strings.routines.deleteConfirm(routine?.name ?? '')}
      onClose={onClose}
    >
      <p className="mb-4 text-slate-300">{strings.routines.deleteKeepsHistory}</p>
      <div className="flex flex-col gap-2">
        <Button variant="danger" block onClick={onConfirm}>
          {strings.routines.delete}
        </Button>
        <Button variant="ghost" block onClick={onClose}>
          {strings.common.cancel}
        </Button>
      </div>
    </BottomSheet>
  );
}
