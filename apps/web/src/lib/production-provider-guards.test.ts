import { afterEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { resolveEnrichmentProvider } from './ai-provider';
import { resolveEnrichmentProviderForUser } from './ai-provider-resolve';
import { resolveMediaProvider } from './media-provider';
import { resolveMarketResearchToolProvider } from './market-research-tools';
import { searchMediaCatalog } from './media-catalog-tools';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe('production provider fail-closed guards', () => {
  it('refuses stub or default enrichment providers in production only', () => {
    expect(resolveEnrichmentProvider({}).id).toBe('stub');
    expect(resolveEnrichmentProvider({ NODE_ENV: 'test' }).id).toBe('stub');
    expect(() => resolveEnrichmentProvider({ NODE_ENV: 'production' })).toThrow(
      'AI_PROVIDER_NOT_CONFIGURED',
    );
    expect(() =>
      resolveEnrichmentProvider({ NODE_ENV: 'production', AI_PROVIDER: 'stub' }),
    ).toThrow('AI_PROVIDER_NOT_CONFIGURED');
    expect(() =>
      resolveEnrichmentProvider({ NODE_ENV: 'production', AI_PROVIDER: 'unknown' }),
    ).toThrow('AI_PROVIDER_NOT_CONFIGURED');
  });

  it('refuses stub or default media providers in production only', () => {
    expect(resolveMediaProvider({}).id).toBe('stub');
    expect(resolveMediaProvider({ NODE_ENV: 'test' }).id).toBe('stub');
    expect(() => resolveMediaProvider({ NODE_ENV: 'production' })).toThrow(
      'MEDIA_PROVIDER_NOT_CONFIGURED',
    );
    expect(() =>
      resolveMediaProvider({ NODE_ENV: 'production', MEDIA_PROVIDER: 'stub' }),
    ).toThrow('MEDIA_PROVIDER_NOT_CONFIGURED');
    expect(() =>
      resolveMediaProvider({ NODE_ENV: 'production', MEDIA_PROVIDER: 'google' }),
    ).toThrow('MEDIA_PROVIDER_NOT_CONFIGURED');
  });

  it('refuses stub or keyless market research tools in production only', () => {
    expect(resolveMarketResearchToolProvider({}).id).toBe('stub');
    expect(resolveMarketResearchToolProvider({ NODE_ENV: 'test' }).id).toBe('stub');
    expect(() =>
      resolveMarketResearchToolProvider({ NODE_ENV: 'production' }),
    ).toThrow('MARKET_RESEARCH_NOT_CONFIGURED');
    expect(() =>
      resolveMarketResearchToolProvider({
        NODE_ENV: 'production',
        MARKET_RESEARCH_PROVIDER: 'stub',
      }),
    ).toThrow('MARKET_RESEARCH_NOT_CONFIGURED');
    expect(
      resolveMarketResearchToolProvider({
        NODE_ENV: 'production',
        MARKET_RESEARCH_PROVIDER: 'auto',
        TAVILY_API_KEY: 'tavily-test',
        GOOGLE_PLACES_API_KEY: 'places-test',
      }).id,
    ).toBe('live');
  });

  it('refuses stub or keyless media catalog in production only', async () => {
    const devResult = await searchMediaCatalog({
      query: 'Inception',
      env: { NODE_ENV: 'test', MEDIA_CATALOG_PROVIDER: 'stub' },
    });
    expect(devResult.usedStub).toBe(true);
    expect(devResult.mode).toBe('stub');

    await expect(
      searchMediaCatalog({
        query: 'Inception',
        env: { NODE_ENV: 'production', MEDIA_CATALOG_PROVIDER: 'stub' },
      }),
    ).rejects.toMatchObject({ code: 'NOT_CONFIGURED' });
    await expect(
      searchMediaCatalog({
        query: 'Inception',
        env: { NODE_ENV: 'production', MEDIA_CATALOG_PROVIDER: 'auto' },
      }),
    ).rejects.toMatchObject({ code: 'NOT_CONFIGURED' });
  });

  it('logs enrichment resolver failures and returns null in production', async () => {
    const errorSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    vi.stubEnv('NODE_ENV', 'production');
    vi.stubEnv('AI_PROVIDER', 'stub');

    const provider = await resolveEnrichmentProviderForUser(
      null as unknown as SupabaseClient,
      'user-1',
    );

    expect(provider).toBeNull();
    expect(
      errorSpy.mock.calls.some((args) =>
        String(args[0]).includes('[mindloom][observability]'),
      ),
    ).toBe(true);
  });
});
