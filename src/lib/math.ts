/** Rounds to 2 decimals to avoid float artefacts such as 0.1 + 0.2. */
export function roundTo2(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Applies a stepper delta, never going below `min`. */
export function stepValue(value: number, delta: number, min = 0): number {
  return Math.max(min, roundTo2(value + delta));
}
