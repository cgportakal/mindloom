import type { SupabaseClient } from '@supabase/supabase-js';
import { createSupabaseAdminClient } from './supabase/admin';

export const DEFAULT_AI_DAILY_USER_LIMIT = 50;
export const AI_DAILY_WINDOW_MS = 24 * 60 * 60 * 1000;

export type AiQuotaErrorCode = 'QUOTA_EXCEEDED' | 'AI_FAILED';

export type AiQuotaResult =
  | { ok: true; limit: number; used: number }
  | { ok: false; code: AiQuotaErrorCode };

export interface AiQuotaOptions {
  env?: Record<string, string | undefined>;
  nowMs?: number;
  admin?: SupabaseClient;
}

export function resolveAiDailyUserLimit(
  env: Record<string, string | undefined> = process.env,
): number {
  const raw = env.AI_DAILY_USER_LIMIT?.trim();
  if (!raw) {
    return DEFAULT_AI_DAILY_USER_LIMIT;
  }

  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : DEFAULT_AI_DAILY_USER_LIMIT;
}

export async function checkAiQuota(
  admin: SupabaseClient,
  userId: string,
  options: Pick<AiQuotaOptions, 'env' | 'nowMs'> = {},
): Promise<AiQuotaResult> {
  const limit = resolveAiDailyUserLimit(options.env);
  const since = new Date((options.nowMs ?? Date.now()) - AI_DAILY_WINDOW_MS).toISOString();

  try {
    const { count, error } = await admin
      .from('ai_analyses')
      .select('id', { count: 'exact', head: true })
      .eq('requested_by', userId)
      .gte('created_at', since);

    if (error || typeof count !== 'number') {
      return { ok: false, code: 'AI_FAILED' };
    }
    if (count >= limit) {
      return { ok: false, code: 'QUOTA_EXCEEDED' };
    }

    return { ok: true, limit, used: count };
  } catch {
    return { ok: false, code: 'AI_FAILED' };
  }
}

export async function enforceAiQuota(
  userId: string,
  options: AiQuotaOptions = {},
): Promise<AiQuotaResult> {
  const { admin: injectedAdmin, ...queryOptions } = options;
  let admin: SupabaseClient;
  try {
    admin = injectedAdmin ?? createSupabaseAdminClient();
  } catch {
    return { ok: false, code: 'AI_FAILED' };
  }

  return checkAiQuota(admin, userId, queryOptions);
}

/**
 * Returns null when the user still has quota in the last 24 hours, otherwise
 * the error code to return before resolving a provider or calling a tool.
 */
export async function getAiQuotaError(
  userId: string,
  options: AiQuotaOptions = {},
): Promise<AiQuotaErrorCode | null> {
  const quota = await enforceAiQuota(userId, options);
  return quota.ok ? null : quota.code;
}
