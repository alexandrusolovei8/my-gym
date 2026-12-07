import {
  fromDisplayWeight,
  isWeightUnit,
  KG_PER_LB,
  stepWeightKg,
  toDisplayWeight,
  WEIGHT_STEP,
} from './units';

describe('weight units', () => {
  it('leaves kilograms untouched', () => {
    expect(toDisplayWeight(62.5, 'kg')).toBe(62.5);
    expect(fromDisplayWeight(62.5, 'kg')).toBe(62.5);
  });

  it('converts to pounds rounded to a quarter', () => {
    expect(toDisplayWeight(100, 'lb')).toBe(220.5);
    expect(toDisplayWeight(KG_PER_LB * 45, 'lb')).toBe(45);
    expect(toDisplayWeight(0, 'lb')).toBe(0);
  });

  it('round-trips the plate weights people type in pounds', () => {
    for (const lb of [2.5, 5, 45, 135, 225, 315, 405, 999.75]) {
      expect(toDisplayWeight(fromDisplayWeight(lb, 'lb'), 'lb')).toBe(lb);
    }
  });

  it('steps on the grid of the display unit', () => {
    const kg225 = fromDisplayWeight(225, 'lb');
    expect(toDisplayWeight(stepWeightKg(kg225, WEIGHT_STEP.lb, 'lb'), 'lb')).toBe(230);
    expect(stepWeightKg(60, WEIGHT_STEP.kg, 'kg')).toBe(62.5);
    expect(stepWeightKg(2, -WEIGHT_STEP.kg, 'kg')).toBe(0);
    expect(stepWeightKg(fromDisplayWeight(3, 'lb'), -WEIGHT_STEP.lb, 'lb')).toBe(0);
  });

  it('recognises valid units', () => {
    expect(isWeightUnit('lb')).toBe(true);
    expect(isWeightUnit('stone')).toBe(false);
    expect(isWeightUnit(undefined)).toBe(false);
  });
});
