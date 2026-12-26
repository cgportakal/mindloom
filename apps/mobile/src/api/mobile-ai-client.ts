export type MobileAiLocale = 'tr' | 'en';

export interface SocraticPendingView {
  question: string;
  dimension: string;
  suggestions: string[];
}

export interface SocraticSessionView {
  id: string;
  status: 'active' | 'complete';
  pending: SocraticPendingView | null;
  completenessScore: number;
  missingDimensions: string[];
  updatedAt: string;
}

export interface SocraticStartSuccess {
  status: 'success';
  session: SocraticSessionView;
  provider: string;
  model: string;
  usedStub: boolean;
  persisted: boolean;
}

export interface SocraticAnswerInput {
  ideaId: string;
  sessionId: string;
  answer: string;
  applyToDocument: boolean;
  locale: MobileAiLocale;
}

export interface SocraticAnswerSuccess {
  status: 'success';
  session: SocraticSessionView;
  timelineEntryId: string;
  documentUpdated: boolean;
  persisted: boolean;
}

export interface MobileAiClientError {
  status: 'error';
  code: string;
}

export type MobileAiResult<T> = T | MobileAiClientError;

export interface MobileAiRequestOptions {
  baseUrl?: string;
  accessToken?: string;
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
}

export const MOBILE_AI_TIMEOUT_MS = 90_000;

export function resolveMobileWebUrl(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const raw = env.EXPO_PUBLIC_WEB_URL?.trim();
  if (!raw) {
    return null;
  }
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return raw.replace(/\/+$/, '');
  } catch {
    return null;
  }
}

export function buildMobileAiRequest(
  baseUrl: string,
  path: string,
  token: string,
  body: unknown,
): { url: string; init: RequestInit } {
  return {
    url: `${baseUrl.replace(/\/+$/, '')}${path}`,
    init: {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(body),
    },
  };
}

export function normalizeMobileAiError(status: number, payload: unknown): MobileAiClientError {
  if (
    typeof payload === 'object' &&
    payload !== null &&
    (payload as { status?: unknown }).status === 'error' &&
    typeof (payload as { code?: unknown }).code === 'string'
  ) {
    return { status: 'error', code: (payload as { code: string }).code };
  }
  if (status === 401) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }
  if (status === 429) {
    return { status: 'error', code: 'QUOTA_EXCEEDED' };
  }
  return { status: 'error', code: 'AI_FAILED' };
}

export async function postMobileAi<T>(
  path: string,
  body: unknown,
  options: MobileAiRequestOptions = {},
): Promise<MobileAiResult<T>> {
  const baseUrl = options.baseUrl ?? resolveMobileWebUrl();
  if (!baseUrl) {
    return { status: 'error', code: 'WEB_URL_MISSING' };
  }
  if (!options.accessToken) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { url, init } = buildMobileAiRequest(baseUrl, path, options.accessToken, body);
  const fetchImpl = options.fetchImpl ?? fetch;

  try {
    const response = await fetchImpl(url, {
      ...init,
      signal: AbortSignal.timeout(options.timeoutMs ?? MOBILE_AI_TIMEOUT_MS),
    });
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    if (!response.ok) {
      return normalizeMobileAiError(response.status, payload);
    }
    if (
      typeof payload === 'object' &&
      payload !== null &&
      (payload as { status?: unknown }).status === 'success'
    ) {
      return payload as T;
    }
    return { status: 'error', code: 'AI_FAILED' };
  } catch {
    return { status: 'error', code: 'NETWORK_ERROR' };
  }
}
