import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { isCsvFormat, type CsvFormat } from '@/lib/csv';
import { isWeightUnit, type WeightUnit } from '@/lib/units';
import { DEFAULT_REST_SECONDS } from './defaults';

const isRestSeconds = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0;

interface PreferencesState {
  weightUnit: WeightUnit;
  /** Rest after a set in seconds; 0 disables the timer. Exercises can override it. */
  restSeconds: number;
  csvFormat: CsvFormat;
  setWeightUnit: (unit: WeightUnit) => void;
  setRestSeconds: (seconds: number) => void;
  setCsvFormat: (format: CsvFormat) => void;
}

/** User preferences that live on this device (not in the backup). */
export const usePreferencesStore = create<PreferencesState>()(
  persist(
    (set) => ({
      weightUnit: 'kg',
      restSeconds: DEFAULT_REST_SECONDS,
      csvFormat: 'excel-es',
      setWeightUnit: (weightUnit) => {
        set({ weightUnit });
      },
      setRestSeconds: (restSeconds) => {
        set({ restSeconds });
      },
      setCsvFormat: (csvFormat) => {
        set({ csvFormat });
      },
    }),
    {
      name: 'gymlog-preferences',
      version: 1,
      // Ignore anything stored that is not a known value (old or tampered data).
      merge: (persisted, current) => {
        const stored = (persisted ?? {}) as Partial<PreferencesState>;
        return {
          ...current,
          ...(isWeightUnit(stored.weightUnit) && { weightUnit: stored.weightUnit }),
          ...(isRestSeconds(stored.restSeconds) && { restSeconds: stored.restSeconds }),
          ...(isCsvFormat(stored.csvFormat) && { csvFormat: stored.csvFormat }),
        };
      },
    },
  ),
);
