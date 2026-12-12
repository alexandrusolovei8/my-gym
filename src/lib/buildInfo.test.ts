import { describe, expect, it } from 'vitest';
import { formatBuildInfo } from './buildInfo';

describe('formatBuildInfo', () => {
  it('joins the commit and the commit date', () => {
    expect(formatBuildInfo('0f71e07', '2026-12-12T05:01:58+00:00')).toBe('0f71e07 · 12 dic 2026');
  });

  it('uses the UTC day, so the result does not depend on the time zone', () => {
    expect(formatBuildInfo('abc1234', '2026-12-31T23:30:00-02:00')).toBe('abc1234 · 1 ene 2027');
  });

  it('falls back to the commit when the date is unknown or invalid', () => {
    expect(formatBuildInfo('dev', '')).toBe('dev');
    expect(formatBuildInfo('dev', 'not a date')).toBe('dev');
  });
});
