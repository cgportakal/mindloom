import type { SupabaseClient } from '@supabase/supabase-js';
import { describe, expect, it, vi } from 'vitest';

vi.mock('server-only', () => ({}));
import {
  AI_DAILY_WINDOW_MS,
  DEFAULT_AI_DAILY_USER_LIMIT,
  getAiQuotaError,
  resolveAiDailyUserLimit,
} from './ai-quota';

function fakeAdmin(result: { count: number | null; error: unknown }): {
  admin: SupabaseClient;
  gte: ReturnType<typeof vi.fn>;
  eq: ReturnType<typeof vi.fn>;
} {
  const gte = vi.fn().mockResolvedValue(result);
  const eq = vi.fn().mockReturnValue({ gte });
  const select = vi.fn().mockReturnValue({ eq });
  const from = vi.fn().mockReturnValue({ select });
  return {
    admin: { from } as unknown as SupabaseClient,
    gte,
    eq,
  };
}

describe('resolveAiDailyUserLimit', () => {
  it('uses a positive integer override and falls back for invalid values', () => {
    expect(resolveAiDailyUserLimit({ AI_DAILY_USER_LIMIT: ' 25 ' })).toBe(25);
    expect(resolveAiDailyUserLimit({ AI_DAILY_USER_LIMIT: '0' })).toBe(
      DEFAULT_AI_DAILY_USER_LIMIT,
    );
    expect(resolveAiDailyUserLimit({ AI_DAILY_USER_LIMIT: 'abc' })).toBe(
      DEFAULT_AI_DAILY_USER_LIMIT,
    );
    expect(resolveAiDailyUserLimit({})).toBe(DEFAULT_AI_DAILY_USER_LIMIT);
  });
});

describe('getAiQuotaError', () => {
  const nowMs = Date.parse('2026-12-21T12:00:00.000Z');

  it('returns null below the daily limit and filters the last 24 hours', async () => {
    const { admin, eq, gte } = fakeAdmin({ count: 2, error: null });

    await expect(
      getAiQuotaError('user-1', {
        admin,
        env: { AI_DAILY_USER_LIMIT: '3' },
        nowMs,
      }),
    ).resolves.toBeNull();

    expect(eq).toHaveBeenCalledWith('requested_by', 'user-1');
    expect(gte).toHaveBeenCalledWith(
      'created_at',
      new Date(nowMs - AI_DAILY_WINDOW_MS).toISOString(),
    );
  });

  it('returns QUOTA_EXCEEDED at the limit and does not run the guarded call', async () => {
    const { admin } = fakeAdmin({ count: 2, error: null });
    const externalCall = vi.fn();

    const quotaError = await getAiQuotaError('user-1', {
      admin,
      env: { AI_DAILY_USER_LIMIT: '2' },
      nowMs,
    });

    if (!quotaError) {
      externalCall();
    }

    expect(quotaError).toBe('QUOTA_EXCEEDED');
    expect(externalCall).not.toHaveBeenCalled();
  });

  it('fails closed when the usage query fails', async () => {
    const { admin } = fakeAdmin({ count: null, error: new Error('db down') });
    await expect(
      getAiQuotaError('user-1', { admin, env: { AI_DAILY_USER_LIMIT: '2' }, nowMs }),
    ).resolves.toBe('AI_FAILED');
  });
});
