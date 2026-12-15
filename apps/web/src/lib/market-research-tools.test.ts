import { describe, expect, it, vi } from 'vitest';
import {
  MarketResearchToolError,
  createGooglePlacesSearch,
  createStubMarketResearchTools,
  createTavilySearch,
  resolveMarketResearchToolProvider,
} from './market-research-tools';

function jsonResponse(payload: unknown, status = 200): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('resolveMarketResearchToolProvider', () => {
  it('defaults to stub when keys are missing', () => {
    const tools = resolveMarketResearchToolProvider({});
    expect(tools.id).toBe('stub');
    expect(tools.webProvider).toBe('stub');
    expect(tools.placesProvider).toBe('stub');
  });

  it('selects live tools in auto mode when both keys exist', () => {
    const tools = resolveMarketResearchToolProvider({
      MARKET_RESEARCH_PROVIDER: 'auto',
      TAVILY_API_KEY: 'tavily-test',
      GOOGLE_PLACES_API_KEY: 'places-test',
    });
    expect(tools.id).toBe('live');
    expect(tools.webProvider).toBe('tavily');
    expect(tools.placesProvider).toBe('google_places');
  });

  it('respects explicit stub and validates live configuration', () => {
    expect(
      resolveMarketResearchToolProvider({
        MARKET_RESEARCH_PROVIDER: 'stub',
        TAVILY_API_KEY: 'a',
        GOOGLE_PLACES_API_KEY: 'b',
      }).id,
    ).toBe('stub');

    expect(() =>
      resolveMarketResearchToolProvider({
        MARKET_RESEARCH_PROVIDER: 'live',
        TAVILY_API_KEY: 'a',
      }),
    ).toThrow(MarketResearchToolError);
    expect(() =>
      resolveMarketResearchToolProvider({ MARKET_RESEARCH_PROVIDER: 'unknown' }),
    ).toThrow('MARKET_RESEARCH_PROVIDER_UNSUPPORTED');
  });
});

describe('stub market research tools', () => {
  it('returns deterministic localized web evidence and places', async () => {
    const tools = createStubMarketResearchTools();
    const web = await tools.searchWeb({
      query: 'kahve dükkanı Kadıköy',
      location: 'Kadıköy, İstanbul',
      category: 'kahve dükkanı',
      locale: 'tr',
    });
    const places = await tools.searchPlaces({
      location: 'Kadıköy, İstanbul',
      category: 'kahve dükkanı',
      radiusMeters: 1500,
      locale: 'tr',
    });

    expect(web).toHaveLength(3);
    expect(web.every((item) => item.url.startsWith('https://example.com/mindloom-stub/'))).toBe(true);
    expect(web[0]?.title).toContain('[Stub]');
    expect(places).toHaveLength(3);
    expect(places[0]?.reviews).toHaveLength(1);
    expect(places[0]?.priceLevel).toBe('PRICE_LEVEL_MODERATE');
  });
});

describe('createTavilySearch', () => {
  it('maps Tavily results and filters malformed entries', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        results: [
          { title: 'Trend', url: 'https://example.com/trend', content: 'Talep artıyor' },
          { title: 'Kötü URL', url: 'javascript:alert(1)', content: 'x' },
          { title: 'İkinci', url: 'https://example.com/second', content: 'Kaynak içeriği' },
        ],
      }),
    ) as unknown as typeof fetch;
    const search = createTavilySearch('test-key', fetchMock);

    const results = await search({
      query: 'kahve Kadıköy',
      location: 'Kadıköy',
      category: 'kahve',
      locale: 'tr',
    });

    expect(results).toEqual([
      {
        title: 'Trend',
        url: 'https://example.com/trend',
        content: 'Talep artıyor',
      },
      {
        title: 'İkinci',
        url: 'https://example.com/second',
        content: 'Kaynak içeriği',
      },
    ]);
    const call = (fetchMock as unknown as { mock: { calls: [string, RequestInit][] } }).mock
      .calls[0];
    expect(call?.[0]).toBe('https://api.tavily.com/search');
    const body = JSON.parse(String(call?.[1].body)) as {
      api_key: string;
      max_results: number;
    };
    expect(body.api_key).toBe('test-key');
    expect(body.max_results).toBe(5);
  });

  it('maps HTTP failures to a typed error', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({ error: 'rate limit' }, 429),
    ) as unknown as typeof fetch;
    const search = createTavilySearch('test-key', fetchMock);
    await expect(
      search({ query: 'q', location: 'l', category: 'c', locale: 'tr' }),
    ).rejects.toMatchObject({ code: 'TAVILY_HTTP_ERROR', status: 429 });
  });
});

describe('createGooglePlacesSearch', () => {
  it('maps Places API responses and limits reviews', async () => {
    const fetchMock = vi.fn(async () =>
      jsonResponse({
        places: [
          {
            id: 'place-1',
            displayName: { text: 'Kafe A' },
            formattedAddress: 'Kadıköy, İstanbul',
            rating: 4.4,
            userRatingCount: 120,
            priceLevel: 'PRICE_LEVEL_MODERATE',
            primaryType: 'cafe',
            reviews: [
              { rating: 4, text: { text: 'Güzel ama kuyruk uzun.' } },
              { rating: 2, text: { text: 'Fiyatlar yüksek.' } },
              { rating: 5, text: { text: 'Personel ilgili.' } },
              { rating: 3, text: { text: 'Dördüncü yorum.' } },
            ],
          },
        ],
      }),
    ) as unknown as typeof fetch;
    const search = createGooglePlacesSearch('places-key', fetchMock);

    const places = await search({
      location: 'Kadıköy, İstanbul',
      category: 'kahve dükkanı',
      radiusMeters: 1500,
      locale: 'tr',
    });

    expect(places).toEqual([
      {
        name: 'Kafe A',
        address: 'Kadıköy, İstanbul',
        rating: 4.4,
        reviewCount: 120,
        priceLevel: 'PRICE_LEVEL_MODERATE',
        primaryType: 'cafe',
        reviews: [
          { text: 'Güzel ama kuyruk uzun.', rating: 4 },
          { text: 'Fiyatlar yüksek.', rating: 2 },
          { text: 'Personel ilgili.', rating: 5 },
        ],
      },
    ]);

    const call = (fetchMock as unknown as { mock: { calls: [string, RequestInit][] } }).mock
      .calls[0];
    expect(call?.[0]).toBe('https://places.googleapis.com/v1/places:searchText');
    const headers = call?.[1].headers as Record<string, string>;
    expect(headers['X-Goog-Api-Key']).toBe('places-key');
    expect(headers['X-Goog-FieldMask']).toContain('places.reviews');
    const body = JSON.parse(String(call?.[1].body)) as {
      textQuery: string;
      languageCode: string;
    };
    expect(body.textQuery).toBe('kahve dükkanı Kadıköy, İstanbul');
    expect(body.languageCode).toBe('tr');
  });

  it('throws a typed error for invalid payloads', async () => {
    const fetchMock = vi.fn(async () => jsonResponse({ places: 'bad' })) as unknown as typeof fetch;
    const search = createGooglePlacesSearch('places-key', fetchMock);
    await expect(
      search({ location: 'Kadıköy', category: 'kahve', radiusMeters: 1500, locale: 'tr' }),
    ).rejects.toMatchObject({ code: 'PLACES_INVALID_RESPONSE' });
  });
});
