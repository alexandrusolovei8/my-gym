import { create } from 'zustand';

export interface Toast {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

interface ToastState {
  toast: Toast | null;
  show: (toast: Omit<Toast, 'id'>) => void;
  dismiss: () => void;
}

let nextId = 1;

/** A single, short-lived message at the bottom of the screen (e.g. "Borrado · Deshacer"). */
export const useToastStore = create<ToastState>()((set) => ({
  toast: null,
  show: (toast) => {
    set({ toast: { ...toast, id: nextId++ } });
  },
  dismiss: () => {
    set({ toast: null });
  },
}));
