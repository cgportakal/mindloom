import { describe, expect, it } from 'vitest';
import {
  MAX_SYNC_ATTEMPTS,
  SYNC_IDLE_POLL_MS,
  nextSyncPollDelayMs,
  retryDelayMs,
} from './backoff';

const alwaysFull = () => 1;
const half = () => 0.5;

describe('retryDelayMs', () => {
  it('uses full jitter below the exponential cap', () => {
    expect(retryDelayMs(1, alwaysFull)).toBe(1_000);
    expect(retryDelayMs(1, half)).toBe(500);
    expect(retryDelayMs(1, () => 0)).toBe(0);
  });

  it('grows the jitter cap exponentially per attempt', () => {
    expect([1, 2, 3, 4].map((attempt) => retryDelayMs(attempt, alwaysFull))).toEqual([
      1_000, 2_000, 4_000, 8_000,
    ]);
    expect([1, 2, 3, 4].map((attempt) => retryDelayMs(attempt, half))).toEqual([
      500, 1_000, 2_000, 4_000,
    ]);
  });

  it('caps the ceiling at five minutes', () => {
    expect(retryDelayMs(9, alwaysFull)).toBe(256_000);
    expect(retryDelayMs(10, alwaysFull)).toBe(300_000);
    expect(retryDelayMs(100, alwaysFull)).toBe(300_000);
    expect(retryDelayMs(Number.MAX_SAFE_INTEGER, alwaysFull)).toBe(300_000);
  });

  it('clamps invalid random values and attempt counts', () => {
    expect(retryDelayMs(0, alwaysFull)).toBe(1_000);
    expect(retryDelayMs(Number.NaN, alwaysFull)).toBe(1_000);
    expect(retryDelayMs(Number.POSITIVE_INFINITY, half)).toBe(500);
    expect(retryDelayMs(2.9, half)).toBe(1_000);
    expect(retryDelayMs(1, () => 2)).toBe(1_000);
    expect(retryDelayMs(1, () => -1)).toBe(0);
    expect(retryDelayMs(1, () => Number.NaN)).toBe(0);
  });

  it('caps attempts at ten tries', () => {
    expect(MAX_SYNC_ATTEMPTS).toBe(10);
  });
});

describe('nextSyncPollDelayMs', () => {
  const now = 1_000_000;

  it('returns the idle delay when no retry is scheduled', () => {
    expect(nextSyncPollDelayMs(null, now)).toBe(SYNC_IDLE_POLL_MS);
    expect(nextSyncPollDelayMs(undefined, now)).toBe(SYNC_IDLE_POLL_MS);
    expect(nextSyncPollDelayMs(Number.NaN, now)).toBe(SYNC_IDLE_POLL_MS);
  });

  it('schedules due retries immediately', () => {
    expect(nextSyncPollDelayMs(now - 1, now)).toBe(0);
    expect(nextSyncPollDelayMs(now, now)).toBe(0);
  });

  it('waits until the planned retry time within the ceiling', () => {
    expect(nextSyncPollDelayMs(now + 5_000, now)).toBe(5_000);
    expect(nextSyncPollDelayMs(now + 300_000, now)).toBe(300_000);
    expect(nextSyncPollDelayMs(now + 999_999, now)).toBe(300_000);
    expect(nextSyncPollDelayMs(now + 12_000, now, 1_000)).toBe(12_000);
  });

  it('falls back to idle delay for an invalid clock', () => {
    expect(nextSyncPollDelayMs(now, Number.NaN)).toBe(SYNC_IDLE_POLL_MS);
  });
});
