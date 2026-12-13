import { describe, expect, it } from 'vitest';
import { normalizeSnoozeMinutes } from './reminder-action';

describe('normalizeSnoozeMinutes', () => {
  it('accepts values within bounds', () => {
    expect(normalizeSnoozeMinutes(60)).toBe(60);
    expect(normalizeSnoozeMinutes(1440)).toBe(1440);
    expect(normalizeSnoozeMinutes(90.4)).toBe(90);
  });

  it('rejects out of range and non numeric values', () => {
    expect(normalizeSnoozeMinutes(5)).toBeNull();
    expect(normalizeSnoozeMinutes(8 * 24 * 60)).toBeNull();
    expect(normalizeSnoozeMinutes('60')).toBeNull();
    expect(normalizeSnoozeMinutes(Number.NaN)).toBeNull();
  });
});
