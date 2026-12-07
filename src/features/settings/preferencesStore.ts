import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { isWeightUnit, type WeightUnit } from '@/lib/units';

interface PreferencesState {
  weightUnit: WeightUnit;
  setWeightUnit: (unit: WeightUnit) => void;
}

/** User preferences that live on this device (not in the backup). */
export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      weightUnit: 'kg',
      setWeightUnit: (weightUnit) => {
        set({ weightUnit });
      },
    }),
    {
      name: 'gymlog-preferences',
      version: 1,
      // Ignore anything stored that is not a known unit (old or tampered data).
      merge: (persisted, current) => {
        const unit = (persisted as Partial<PreferencesState> | undefined)?.weightUnit;
        return isWeightUnit(unit) ? { ...current, weightUnit: unit } : current;
      },
    },
  ),
);
