import { describe, expect, it } from 'vitest';
import { createRateLimiter } from './rate-limit';

describe('createRateLimiter', () => {
  it('allows requests up to the limit and reports remaining quota', () => {
    const limiter = createRateLimiter({ limit: 2, windowMs: 60_000 });

    expect(limiter.check('user-a', 1_000)).toEqual({
      allowed: true,
      remaining: 1,
      retryAfterSeconds: 0,
    });
    expect(limiter.check('user-a', 2_000)).toEqual({
      allowed: true,
      remaining: 0,
      retryAfterSeconds: 0,
    });
  });

  it('blocks over-limit requests with Retry-After seconds', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 });

    limiter.check('user-a', 10_000);
    expect(limiter.check('user-a', 15_000)).toEqual({
      allowed: false,
      remaining: 0,
      retryAfterSeconds: 55,
    });
  });

  it('resets the bucket after the window passes', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000 });

    expect(limiter.check('user-a', 1_000).allowed).toBe(true);
    expect(limiter.check('user-a', 1_500).allowed).toBe(false);
    expect(limiter.check('user-a', 2_000)).toEqual({
      allowed: true,
      remaining: 0,
      retryAfterSeconds: 0,
    });
  });

  it('keeps separate buckets per key', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 60_000 });

    expect(limiter.check('user-a', 1_000).allowed).toBe(true);
    expect(limiter.check('user-b', 1_000).allowed).toBe(true);
    expect(limiter.check('user-a', 1_001).allowed).toBe(false);
  });

  it('evicts old keys when the key cap is reached', () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 1_000, maxKeys: 16 });

    expect(limiter.check('user-0', 1_000).allowed).toBe(true);
    for (let index = 1; index < 16; index += 1) {
      expect(limiter.check(`user-${index}`, 1_000).allowed).toBe(true);
    }
    expect(limiter.check('user-16', 2_000).allowed).toBe(true);
    expect(limiter.check('user-0', 2_000).allowed).toBe(true);
  });
});
