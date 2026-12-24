import { createContext } from 'react';

/**
 * Element of the bottom dock where a screen can portal its primary actions, so
 * they sit within thumb reach and stack with the rest timer and toasts.
 */
export const DockSlotContext = createContext<HTMLElement | null>(null);
