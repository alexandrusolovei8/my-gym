import { strings } from '@/lib/strings';
import { useToastStore } from './toastStore';

/**
 * Waits for a write (IndexedDB, import, export) and tells the user when it
 * fails, so an error never disappears inside an ignored promise.
 */
export async function guard(
  operation: Promise<unknown>,
  message: string = strings.errors.saveFailed,
): Promise<void> {
  try {
    await operation;
  } catch (error) {
    console.error(error);
    useToastStore.getState().show({ message, tone: 'error' });
  }
}
