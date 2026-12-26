import { describe, expect, it, vi } from 'vitest';
import {
  buildMobileAiRequest,
  normalizeMobileAiError,
  postMobileAi,
  resolveMobileWebUrl,
  type ActionPlanImportSuccess,
  type AdvisoryPivotSuccess,
  type MarketResearchSuccess,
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

  it('posts market research payloads to the market-research endpoint', async () => {
    const marketResearchFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'success',
          report: {
            id: 'analysis-1',
            report: {
              executiveVerdict: { summary: 'Fırsat var.', competitionScore: 6 },
              localCompetitionSummary: {
                density: 'medium',
                competitors: [],
                opportunityGaps: ['a', 'b', 'c'],
                demandTrends: ['trend'],
              },
              estimatedCapitalBreakdown: {
                minAmount: 1000,
                maxAmount: 5000,
                currency: 'TRY',
                items: [{ category: 'Kira', range: '1000-5000', note: 'not' }],
              },
              regulatoryAndOperationalNotes: ['not'],
              citations: [{ title: 'Kaynak', url: 'https://example.com' }],
            },
            query: {
              location: 'Kadıköy, İstanbul',
              category: 'kahve dükkanı',
              radiusMeters: 1500,
              currencyCode: 'TRY',
            },
            providerModel: 'stub',
            estimatedCostUsd: 0,
            usedStub: true,
            toolMode: 'stub',
            createdAt: '2026-12-26T00:00:00.000Z',
          },
          provider: 'stub',
          model: 'stub',
          estimatedCostUsd: 0,
          usedStub: true,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const result = await postMobileAi<MarketResearchSuccess>(
      '/api/mobile/ai/market-research',
      {
        ideaId: 'idea-1',
        location: 'Kadıköy, İstanbul',
        category: 'kahve dükkanı',
        radiusMeters: 1500,
        locale: 'tr',
      },
      {
        baseUrl: 'https://mindloom.example',
        accessToken: 'token-123',
        fetchImpl: marketResearchFetch as unknown as typeof fetch,
      },
    );

    expect(result.status).toBe('success');
    const [url, init] = marketResearchFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://mindloom.example/api/mobile/ai/market-research');
    expect(String(init.body)).toContain('"radiusMeters":1500');
  });

  it('posts advisory pivot branch requests to the pivot endpoint', async () => {
    const advisoryFetch = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: 'success', branchName: 'pivot-abcd1234' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      }),
    );

    const result = await postMobileAi<AdvisoryPivotSuccess>(
      '/api/mobile/ai/advisory-board/pivot',
      { ideaId: 'idea-1', pivotIndex: 1 },
      {
        baseUrl: 'https://mindloom.example',
        accessToken: 'token-123',
        fetchImpl: advisoryFetch as unknown as typeof fetch,
      },
    );

    expect(result).toEqual({ status: 'success', branchName: 'pivot-abcd1234' });
    const [url, init] = advisoryFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://mindloom.example/api/mobile/ai/advisory-board/pivot');
    expect(String(init.body)).toContain('"pivotIndex":1');
  });

  it('posts action plan import requests to the import endpoint', async () => {
    const importFetch = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          status: 'success',
          taskCount: 15,
          alreadyImported: false,
          stageUpdated: true,
        }),
        { status: 200, headers: { 'content-type': 'application/json' } },
      ),
    );

    const result = await postMobileAi<ActionPlanImportSuccess>(
      '/api/mobile/ai/action-plan/import',
      { ideaId: 'idea-1', analysisId: 'analysis-1' },
      {
        baseUrl: 'https://mindloom.example',
        accessToken: 'token-123',
        fetchImpl: importFetch as unknown as typeof fetch,
      },
    );

    expect(result).toEqual({
      status: 'success',
      taskCount: 15,
      alreadyImported: false,
      stageUpdated: true,
    });
    const [url, init] = importFetch.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://mindloom.example/api/mobile/ai/action-plan/import');
    expect(String(init.body)).toContain('"analysisId":"analysis-1"');
  });
});
