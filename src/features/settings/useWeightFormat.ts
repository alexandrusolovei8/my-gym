import { useMemo } from 'react';
import { formatWeight } from '@/lib/format';
import { toDisplayWeight, type WeightUnit } from '@/lib/units';
import { usePreferencesStore } from './preferencesStore';

export interface WeightFormat {
  unit: WeightUnit;
  /** kg -> number in the user's unit. */
  value: (kg: number) => number;
  /** kg -> "62,5" in the user's unit. */
  number: (kg: number) => string;
  /** kg -> "62,5 kg" / "137,75 lb". */
  withUnit: (kg: number) => string;
}

export function weightFormat(unit: WeightUnit): WeightFormat {
  const value = (kg: number) => toDisplayWeight(kg, unit);
  const number = (kg: number) => formatWeight(value(kg));
  return { unit, value, number, withUnit: (kg) => `${number(kg)} ${unit}` };
}

/** Formats stored kg in the unit chosen in Settings. */
export function useWeightFormat(): WeightFormat {
  const unit = usePreferencesStore((state) => state.weightUnit);
  return useMemo(() => weightFormat(unit), [unit]);
}
