import { describe, expect, it } from 'vitest';
import { clampProgress } from './reader-action';

describe('clampProgress', () => {
  it('clamps values into the 0-100 range', () => {
    expect(clampProgress(-5)).toBe(0);
    expect(clampProgress(42.345)).toBe(42.35);
    expect(clampProgress(140)).toBe(100);
  });

  it('rejects non numeric values', () => {
    expect(clampProgress('42')).toBeNull();
    expect(clampProgress(Number.NaN)).toBeNull();
    expect(clampProgress(undefined)).toBeNull();
  });
});
