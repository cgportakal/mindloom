import { describe, expect, it, vi } from 'vitest';
import {
  buildMobileAiRequest,
  normalizeMobileAiError,
  postMobileAi,
  resolveMobileWebUrl,
  type SocraticStartSuccess,
} from './mobile-ai-client';

describe('resolveMobileWebUrl', () => {
  it('accepts http/https URLs and strips trailing slashes', () => {
    expect(resolveMobileWebUrl({ EXPO_PUBLIC_WEB_URL: 'https://mindloom.example/' })).toBe(
      'https://mindloom.example',
    );
    expect(resolveMobileWebUrl({ EXPO_PUBLIC_WEB_URL: 'http://127.0.0.1:3000///' })).toBe(
      'http://127.0.0.1:3000',
    );
  });

  it('rejects missing or non-http values', () => {
    expect(resolveMobileWebUrl({})).toBeNull();
    expect(resolveMobileWebUrl({ EXPO_PUBLIC_WEB_URL: 'javascript:alert(1)' })).toBeNull();
  });
});

describe('buildMobileAiRequest', () => {
  it('builds a JSON bearer request', () => {
    const { url, init } = buildMobileAiRequest(
      'https://mindloom.example/',
      '/api/mobile/ai/socratic/start',
      'token-123',
      { ideaId: 'idea-1', locale: 'tr' },
    );
    expect(url).toBe('https://mindloom.example/api/mobile/ai/socratic/start');
    expect(init.method).toBe('POST');
    expect(init.headers).toEqual({
      'content-type': 'application/json',
      Authorization: 'Bearer token-123',
    });
    expect(init.body).toBe(JSON.stringify({ ideaId: 'idea-1', locale: 'tr' }));
  });
});

describe('normalizeMobileAiError', () => {
  it('prefers the server error code and maps fallback HTTP statuses', () => {
    expect(normalizeMobileAiError(500, { status: 'error', code: 'QUOTA_EXCEEDED' })).toEqual({
      status: 'error',
      code: 'QUOTA_EXCEEDED',
    });
    expect(normalizeMobileAiError(401, null)).toEqual({
      status: 'error',
      code: 'UNAUTHENTICATED',
    });
    expect(normalizeMobileAiError(429, null)).toEqual({
      status: 'error',
      code: 'QUOTA_EXCEEDED',
    });
    expect(normalizeMobileAiError(500, null)).toEqual({
      status: 'error',
      code: 'AI_FAILED',
    });
  });
});

describe('postMobileAi', () => {
  const fetchImpl = vi.fn();

  it('posts to the configured endpoint and returns success payloads', async () => {
    fetchImpl.mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'success',
          session: {
            id: 'session-1',
            status: 'active',
            pending: { question: 'Hedef kitle?', dimension: 'audience', suggestions: [] },
            completenessScore: 25,
            missingDimensions: ['audience'],
            updatedAt: '2026-12-26T00:00:00.000Z',
          },
          provider: 'stub',
          model: 'stub',
          usedStub: true,
          persisted: true,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const result = await postMobileAi<SocraticStartSuccess>(
      '/api/mobile/ai/socratic/start',
      { ideaId: 'idea-1', locale: 'tr' },
      {
        baseUrl: 'https://mindloom.example',
        accessToken: 'token-123',
        fetchImpl: fetchImpl as unknown as typeof fetch,
      },
    );

    expect(result.status).toBe('success');
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://mindloom.example/api/mobile/ai/socratic/start');
    expect(init.headers).toMatchObject({
      Authorization: 'Bearer token-123',
      'content-type': 'application/json',
    });
    expect(String(init.body)).toContain('"ideaId":"idea-1"');
  });

  it('maps HTTP errors and network failures without throwing', async () => {
    const errorResult = await postMobileAi(
      '/api/mobile/ai/socratic/answer',
      {
        ideaId: 'idea-1',
        sessionId: 'session-1',
        answer: 'Yanıt',
        applyToDocument: true,
        locale: 'tr',
      },
      {
        baseUrl: 'https://mindloom.example',
        accessToken: 'token-123',
        fetchImpl: (async () =>
          new Response(JSON.stringify({ status: 'error', code: 'SESSION_COMPLETE' }), {
            status: 409,
          })) as unknown as typeof fetch,
      },
    );
    expect(errorResult).toEqual({ status: 'error', code: 'SESSION_COMPLETE' });

    const networkResult = await postMobileAi(
      '/api/mobile/ai/socratic/start',
      {},
      {
        baseUrl: 'https://mindloom.example',
        accessToken: 'token-123',
        fetchImpl: (async () => {
          throw new Error('offline');
        }) as unknown as typeof fetch,
      },
    );
    expect(networkResult).toEqual({ status: 'error', code: 'NETWORK_ERROR' });

    const missingUrl = await postMobileAi('/api/mobile/ai/socratic/start', {}, {
      accessToken: 'token-123',
      fetchImpl: fetchImpl as unknown as typeof fetch,
      baseUrl: '',
    });
    expect(missingUrl).toEqual({ status: 'error', code: 'WEB_URL_MISSING' });
  });
});
