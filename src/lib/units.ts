import { roundTo2 } from './math';

export const WEIGHT_UNITS = ['kg', 'lb'] as const;
export type WeightUnit = (typeof WEIGHT_UNITS)[number];

/** Exact, by international definition. */
export const KG_PER_LB = 0.45359237;

/** Stepper increment in each unit: the smallest common plate pair. */
export const WEIGHT_STEP: Record<WeightUnit, number> = { kg: 2.5, lb: 5 };

export const isWeightUnit = (value: unknown): value is WeightUnit =>
  WEIGHT_UNITS.includes(value as WeightUnit);

/**
 * Weight as shown to the user. Data is always stored in kg; pounds are rounded
 * to 0.25 so 100 kg reads "220,5 lb" instead of "220,462…".
 */
export function toDisplayWeight(kg: number, unit: WeightUnit): number {
  if (unit === 'kg') return kg;
  return Math.round((kg / KG_PER_LB) * 4) / 4;
}

/** A weight typed or stepped by the user, back to kg for storage. */
export function fromDisplayWeight(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? roundTo2(value) : roundTo2(value * KG_PER_LB);
}

/**
 * Applies a stepper delta expressed in the display unit, so in pounds the
 * values stay on the 5 lb grid the user sees (225 → 230), not on a kg grid.
 */
export function stepWeightKg(kg: number, delta: number, unit: WeightUnit, min = 0): number {
  const next = Math.max(min, toDisplayWeight(kg, unit) + delta);
  return fromDisplayWeight(next, unit);
}
