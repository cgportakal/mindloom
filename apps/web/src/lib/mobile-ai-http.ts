import { NextResponse } from 'next/server';
import type { SupabaseClient } from '@supabase/supabase-js';
import { readJsonBodyWithLimit } from './request-body';
import { createSupabaseAccessTokenClient } from './supabase/server';

export const MAX_MOBILE_AI_BODY_BYTES = 64 * 1024;

export type MobileAiErrorCode =
  | 'INVALID_REQUEST'
  | 'INVALID_INPUT'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'AI_BLOCKED'
  | 'AI_PROVIDER_NOT_CONFIGURED'
  | 'QUOTA_EXCEEDED'
  | 'EMPTY_CONTENT'
  | 'CONTENT_TOO_LONG'
  | 'EMPTY_ANSWER'
  | 'ANSWER_TOO_LONG'
  | 'SESSION_NOT_FOUND'
  | 'SESSION_COMPLETE'
  | 'NO_NEW_ENTRIES'
  | 'NO_CHANGES'
  | 'LEDGER_FAILED'
  | 'VERSION_CONFLICT'
  | 'TOOL_NOT_CONFIGURED'
  | 'TOOL_FAILED'
  | 'NO_EVIDENCE'
  | 'PIVOT_INVALID'
  | 'CREATE_FAILED'
  | 'IMPORT_FAILED'
  | 'UPDATE_FAILED'
  | 'SAVE_FAILED'
  | 'AI_FAILED';

export function jsonNoStore(body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { 'cache-control': 'no-store' },
  });
}

export function mobileAiError(code: MobileAiErrorCode, status?: number): NextResponse {
  return jsonNoStore({ status: 'error', code }, status ?? mobileAiErrorStatus(code));
}

export function mobileAiErrorStatus(code: MobileAiErrorCode): number {
  switch (code) {
    case 'UNAUTHENTICATED':
      return 401;
    case 'INVALID_REQUEST':
    case 'INVALID_INPUT':
    case 'EMPTY_CONTENT':
    case 'CONTENT_TOO_LONG':
    case 'EMPTY_ANSWER':
    case 'ANSWER_TOO_LONG':
    case 'PIVOT_INVALID':
      return 400;
    case 'NOT_FOUND':
    case 'SESSION_NOT_FOUND':
      return 404;
    case 'AI_BLOCKED':
      return 403;
    case 'SESSION_COMPLETE':
    case 'NO_NEW_ENTRIES':
    case 'NO_CHANGES':
    case 'VERSION_CONFLICT':
      return 409;
    case 'QUOTA_EXCEEDED':
      return 429;
    case 'NO_EVIDENCE':
      return 422;
    case 'TOOL_NOT_CONFIGURED':
    case 'AI_PROVIDER_NOT_CONFIGURED':
      return 503;
    case 'SAVE_FAILED':
    case 'CREATE_FAILED':
    case 'IMPORT_FAILED':
    case 'UPDATE_FAILED':
    case 'LEDGER_FAILED':
      return 500;
    case 'TOOL_FAILED':
    case 'AI_FAILED':
      return 502;
  }
}

export function extractBearerToken(header: string | null): string | null {
  if (!header) {
    return null;
  }
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  const token = match?.[1]?.trim();
  return token ? token : null;
}

export async function parseMobileJson(
  request: Request,
): Promise<{ ok: true; body: Record<string, unknown> } | { ok: false; response: NextResponse }> {
  const result = await readJsonBodyWithLimit(request, MAX_MOBILE_AI_BODY_BYTES);
  if (!result.ok) {
    return {
      ok: false,
      response: mobileAiError('INVALID_REQUEST', result.reason === 'too_large' ? 413 : 400),
    };
  }
  const body = result.value;
  if (typeof body !== 'object' || body === null || Array.isArray(body)) {
    return { ok: false, response: mobileAiError('INVALID_REQUEST', 400) };
  }
  return { ok: true, body: body as Record<string, unknown> };
}

export async function authenticateMobileAi(
  request: Request,
): Promise<
  | { ok: true; supabase: SupabaseClient; userId: string }
  | { ok: false; response: NextResponse }
> {
  const token = extractBearerToken(request.headers.get('authorization'));
  if (!token) {
    return { ok: false, response: mobileAiError('UNAUTHENTICATED', 401) };
  }

  let supabase: SupabaseClient;
  try {
    supabase = createSupabaseAccessTokenClient(token);
  } catch {
    return { ok: false, response: mobileAiError('AI_FAILED', 500) };
  }

  const { data, error } = await supabase.auth.getUser(token);
  if (error || !data.user) {
    return { ok: false, response: mobileAiError('UNAUTHENTICATED', 401) };
  }

  return { ok: true, supabase, userId: data.user.id };
}

export function isLocaleValue(value: unknown): value is 'tr' | 'en' {
  return value === 'tr' || value === 'en';
}
