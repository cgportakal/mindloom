import { describe, expect, it } from 'vitest';
import { retryDelayMs } from './backoff';

describe('retryDelayMs', () => {
  it('starts with a one second delay', () => {
    expect(retryDelayMs(1)).toBe(1_000);
  });

  it('doubles the delay on each attempt', () => {
    expect([1, 2, 3, 4].map((attempt) => retryDelayMs(attempt))).toEqual([
      1_000, 2_000, 4_000, 8_000,
    ]);
  });

  it('reaches the five minute ceiling', () => {
    expect(retryDelayMs(9)).toBe(256_000);
    expect(retryDelayMs(10)).toBe(300_000);
  });

  it('never exceeds the ceiling for very large attempt counts', () => {
    expect(retryDelayMs(100)).toBe(300_000);
    expect(retryDelayMs(Number.MAX_SAFE_INTEGER)).toBe(300_000);
  });

  it('treats invalid attempt counts as the first attempt', () => {
    expect(retryDelayMs(0)).toBe(1_000);
    expect(retryDelayMs(-5)).toBe(1_000);
    expect(retryDelayMs(Number.NaN)).toBe(1_000);
    expect(retryDelayMs(Number.POSITIVE_INFINITY)).toBe(1_000);
  });

  it('floors fractional attempt counts', () => {
    expect(retryDelayMs(2.9)).toBe(2_000);
  });
});
