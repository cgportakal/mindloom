import { describe, expect, it } from 'vitest';
import { colors, spacing } from './index';

describe('spacing', () => {
  it('uses React Native compatible numeric values', () => {
    for (const [name, value] of Object.entries(spacing)) {
      expect(Number.isInteger(value), name).toBe(true);
      expect(value, name).toBeGreaterThan(0);
    }
  });

  it('keeps the scale in ascending order', () => {
    expect(spacing.xs).toBeLessThan(spacing.sm);
    expect(spacing.sm).toBeLessThan(spacing.md);
    expect(spacing.md).toBeLessThan(spacing.lg);
    expect(spacing.lg).toBeLessThan(spacing.xl);
  });
});

describe('colors', () => {
  it('uses six digit hex values', () => {
    for (const [name, value] of Object.entries(colors)) {
      expect(value, name).toMatch(/^#[0-9a-fA-F]{6}$/);
    }
  });
});
