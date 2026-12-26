import type { MarketPlaceEvidence, MarketWebEvidence } from '@mindloom/ai';

export interface MarketResearchToolEnv {
  MARKET_RESEARCH_PROVIDER?: string;
  TAVILY_API_KEY?: string;
  GOOGLE_PLACES_API_KEY?: string;
  NODE_ENV?: string;
}

export interface MarketSearchWebParams {
  query: string;
  location: string;
  category: string;
  locale: 'tr' | 'en';
}

export interface MarketSearchPlacesParams {
  location: string;
  category: string;
  radiusMeters: number;
  locale: 'tr' | 'en';
}

export interface MarketResearchToolProvider {
  id: 'stub' | 'live';
  webProvider: 'tavily' | 'stub';
  placesProvider: 'google_places' | 'stub';
  searchWeb(params: MarketSearchWebParams): Promise<MarketWebEvidence[]>;
  searchPlaces(params: MarketSearchPlacesParams): Promise<MarketPlaceEvidence[]>;
}

export class MarketResearchToolError extends Error {
  readonly code: string;
  readonly status: number | undefined;

  constructor(code: string, status?: number) {
    super(code);
    this.name = 'MarketResearchToolError';
    this.code = code;
    this.status = status;
  }
}

const MAX_RESULTS = 5;
const REQUEST_TIMEOUT_MS = 20_000;

function stubSlug(location: string, category: string): string {
  return encodeURIComponent(
    `${location}-${category}`.toLocaleLowerCase('tr-TR').replace(/\s+/g, '-').slice(0, 70),
  );
}

export function createStubMarketResearchTools(): MarketResearchToolProvider {
  return {
    id: 'stub',
    webProvider: 'stub',
    placesProvider: 'stub',
    async searchWeb(params) {
      const slug = stubSlug(params.location, params.category);
      if (params.locale === 'tr') {
        return [
          {
            title: `[Stub] ${params.category} pazar trendleri — ${params.location}`,
            url: `https://example.com/mindloom-stub/${slug}/trends`,
            content: `${params.location} bölgesinde ${params.category} talebi artıyor; müşteriler hızlı erişim, şeffaf fiyat ve güvenilir kalite bekliyor.`,
          },
          {
            title: `[Stub] ${params.category} ruhsat ve operasyon notları — ${params.location}`,
            url: `https://example.com/mindloom-stub/${slug}/regulations`,
            content: `Yerel işletme ruhsatı, hijyen ve tedarik sözleşmeleri başlamadan önce kontrol edilmeli.`,
          },
          {
            title: `[Stub] ${params.category} kurulum maliyetleri — ${params.location}`,
            url: `https://example.com/mindloom-stub/${slug}/costs`,
            content: `Mekân kurulumu, ekipman, ilk stok ve pazarlama kalemleri toplam başlangıç bütçesinin ana bileşenleri.`,
          },
        ];
      }
      return [
        {
          title: `[Stub] ${params.category} market trends — ${params.location}`,
          url: `https://example.com/mindloom-stub/${slug}/trends`,
          content: `Demand for ${params.category} in ${params.location} is growing; customers expect fast access, transparent pricing and reliable quality.`,
        },
        {
          title: `[Stub] ${params.category} licensing and operations — ${params.location}`,
          url: `https://example.com/mindloom-stub/${slug}/regulations`,
          content: `Local business licence, hygiene and supplier contracts should be checked before launch.`,
        },
        {
          title: `[Stub] ${params.category} setup costs — ${params.location}`,
          url: `https://example.com/mindloom-stub/${slug}/costs`,
          content: `Premises setup, equipment, initial stock and marketing are the main starting budget items.`,
        },
      ];
    },
    async searchPlaces(params) {
      const isTr = params.locale === 'tr';
      return [
        {
          name: `${params.category} — ${isTr ? 'Örnek İşletme' : 'Sample Business'} 1`,
          address: isTr ? `${params.location} merkez` : `${params.location} center`,
          rating: 4.2,
          reviewCount: 86,
          priceLevel: 'PRICE_LEVEL_MODERATE',
          primaryType: params.category,
          reviews: [
            {
              text: isTr
                ? 'Fiyatlar yüksek ve yoğun saatlerde bekleme süresi uzun.'
                : 'Prices are high and waits are long during peak hours.',
              rating: 3,
            },
          ],
        },
        {
          name: `${params.category} — ${isTr ? 'Örnek İşletme' : 'Sample Business'} 2`,
          address: isTr ? `${params.location} merkez` : `${params.location} center`,
          rating: 4.5,
          reviewCount: 142,
          priceLevel: 'PRICE_LEVEL_MODERATE',
          primaryType: params.category,
          reviews: [
            {
              text: isTr
                ? 'Hizmet güzel ancak hızlı ve esnek paket seçenekleri sınırlı.'
                : 'Good service, but fast and flexible package options are limited.',
              rating: 4,
            },
          ],
        },
        {
          name: `${params.category} — ${isTr ? 'Örnek İşletme' : 'Sample Business'} 3`,
          address: isTr ? `${params.location} çevresi` : `${params.location} area`,
          rating: 3.9,
          reviewCount: 54,
          priceLevel: 'PRICE_LEVEL_INEXPENSIVE',
          primaryType: params.category,
          reviews: [
            {
              text: isTr
                ? 'Kalite tutarlı değil; müşteriler güvenilir standart arıyor.'
                : 'Quality is inconsistent; customers want a reliable standard.',
              rating: 3,
            },
          ],
        },
      ];
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function validHttpUrl(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  try {
    const url = new URL(value.trim());
    if (url.protocol !== 'http:' && url.protocol !== 'https:') {
      return null;
    }
    return url.href;
  } catch {
    return null;
  }
}

function intOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.round(value))
    : null;
}

export function createTavilySearch(
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): MarketResearchToolProvider['searchWeb'] {
  return async (params) => {
    const query = `${params.category} ${params.location} market trends competitors regulations costs`;
    let response: Response;
    try {
      response = await fetchImpl('https://api.tavily.com/search', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          api_key: apiKey,
          query,
          search_depth: 'basic',
          max_results: MAX_RESULTS,
          include_answer: false,
          include_raw_content: false,
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      throw new MarketResearchToolError('TAVILY_NETWORK_ERROR');
    }

    if (!response.ok) {
      throw new MarketResearchToolError('TAVILY_HTTP_ERROR', response.status);
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new MarketResearchToolError('TAVILY_INVALID_RESPONSE');
    }

    if (!isRecord(payload) || !Array.isArray(payload.results)) {
      throw new MarketResearchToolError('TAVILY_INVALID_RESPONSE');
    }

    const results: MarketWebEvidence[] = [];
    for (const item of payload.results) {
      if (!isRecord(item)) {
        continue;
      }
      const url = validHttpUrl(item.url);
      const title = typeof item.title === 'string' ? item.title.trim() : '';
      const content = typeof item.content === 'string' ? item.content.trim() : '';
      if (!url || !title || !content) {
        continue;
      }
      results.push({ title: title.slice(0, 300), url, content: content.slice(0, 2_000) });
      if (results.length >= MAX_RESULTS) {
        break;
      }
    }

    return results;
  };
}

interface GooglePlaceRecord {
  id?: unknown;
  displayName?: { text?: unknown } | unknown;
  formattedAddress?: unknown;
  rating?: unknown;
  userRatingCount?: unknown;
  priceLevel?: unknown;
  primaryType?: unknown;
  reviews?: unknown;
}

function mapGooglePlace(item: unknown): MarketPlaceEvidence | null {
  if (!isRecord(item)) {
    return null;
  }
  const place = item as GooglePlaceRecord;
  const displayName = isRecord(place.displayName) ? place.displayName.text : null;
  const name = typeof displayName === 'string' ? displayName.trim() : '';
  if (!name) {
    return null;
  }

  const reviews: MarketPlaceEvidence['reviews'] = [];
  if (Array.isArray(place.reviews)) {
    for (const review of place.reviews) {
      if (!isRecord(review) || !isRecord(review.text)) {
        continue;
      }
      const text = typeof review.text.text === 'string' ? review.text.text.trim() : '';
      if (!text) {
        continue;
      }
      reviews.push({
        text: text.slice(0, 500),
        rating:
          typeof review.rating === 'number' &&
          review.rating >= 1 &&
          review.rating <= 5
            ? Math.round(review.rating)
            : null,
      });
      if (reviews.length >= 3) {
        break;
      }
    }
  }

  return {
    name: name.slice(0, 200),
    address:
      typeof place.formattedAddress === 'string' && place.formattedAddress.trim()
        ? place.formattedAddress.trim().slice(0, 400)
        : null,
    rating:
      typeof place.rating === 'number' &&
      Number.isFinite(place.rating) &&
      place.rating >= 0 &&
      place.rating <= 5
        ? place.rating
        : null,
    reviewCount: intOrNull(place.userRatingCount),
    priceLevel:
      typeof place.priceLevel === 'string' && place.priceLevel.trim()
        ? place.priceLevel.trim().slice(0, 40)
        : null,
    primaryType:
      typeof place.primaryType === 'string' && place.primaryType.trim()
        ? place.primaryType.trim().slice(0, 120)
        : null,
    reviews,
  };
}

export function createGooglePlacesSearch(
  apiKey: string,
  fetchImpl: typeof fetch = fetch,
): MarketResearchToolProvider['searchPlaces'] {
  return async (params) => {
    const textQuery = `${params.category} ${params.location}`;
    let response: Response;
    try {
      response = await fetchImpl('https://places.googleapis.com/v1/places:searchText', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'X-Goog-Api-Key': apiKey,
          'X-Goog-FieldMask':
            'places.id,places.displayName,places.formattedAddress,places.rating,places.userRatingCount,places.priceLevel,places.primaryType,places.reviews',
        },
        body: JSON.stringify({
          textQuery,
          languageCode: params.locale === 'tr' ? 'tr' : 'en',
          maxResultCount: MAX_RESULTS,
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      });
    } catch {
      throw new MarketResearchToolError('PLACES_NETWORK_ERROR');
    }

    if (!response.ok) {
      throw new MarketResearchToolError('PLACES_HTTP_ERROR', response.status);
    }

    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      throw new MarketResearchToolError('PLACES_INVALID_RESPONSE');
    }

    if (!isRecord(payload)) {
      throw new MarketResearchToolError('PLACES_INVALID_RESPONSE');
    }
    if (payload.places !== undefined && !Array.isArray(payload.places)) {
      throw new MarketResearchToolError('PLACES_INVALID_RESPONSE');
    }

    const places: MarketPlaceEvidence[] = [];
    for (const item of Array.isArray(payload.places) ? payload.places : []) {
      const mapped = mapGooglePlace(item);
      if (mapped) {
        places.push(mapped);
      }
      if (places.length >= MAX_RESULTS) {
        break;
      }
    }

    return places;
  };
}

function createLiveMarketResearchTools(
  tavilyKey: string,
  placesKey: string,
  fetchImpl: typeof fetch,
): MarketResearchToolProvider {
  const searchWeb = createTavilySearch(tavilyKey, fetchImpl);
  const searchPlaces = createGooglePlacesSearch(placesKey, fetchImpl);
  return {
    id: 'live',
    webProvider: 'tavily',
    placesProvider: 'google_places',
    searchWeb,
    searchPlaces,
  };
}

export function resolveMarketResearchToolProvider(
  env: MarketResearchToolEnv = {
    MARKET_RESEARCH_PROVIDER: process.env.MARKET_RESEARCH_PROVIDER,
    TAVILY_API_KEY: process.env.TAVILY_API_KEY,
    GOOGLE_PLACES_API_KEY: process.env.GOOGLE_PLACES_API_KEY,
    NODE_ENV: process.env.NODE_ENV,
  },
  fetchImpl: typeof fetch = fetch,
): MarketResearchToolProvider {
  const requested = (env.MARKET_RESEARCH_PROVIDER ?? 'auto').trim().toLowerCase();
  const isProduction = (env.NODE_ENV ?? process.env.NODE_ENV) === 'production';
  if (requested === 'stub') {
    if (isProduction) {
      throw new MarketResearchToolError('MARKET_RESEARCH_NOT_CONFIGURED');
    }
    return createStubMarketResearchTools();
  }
  if (requested !== '' && requested !== 'auto' && requested !== 'live') {
    throw new MarketResearchToolError('MARKET_RESEARCH_PROVIDER_UNSUPPORTED');
  }

  const tavilyKey = env.TAVILY_API_KEY?.trim() ?? '';
  const placesKey = env.GOOGLE_PLACES_API_KEY?.trim() ?? '';

  if (requested === 'live') {
    if (!tavilyKey || !placesKey) {
      throw new MarketResearchToolError('MARKET_RESEARCH_NOT_CONFIGURED');
    }
    return createLiveMarketResearchTools(tavilyKey, placesKey, fetchImpl);
  }

  if (requested === 'auto' && tavilyKey && placesKey) {
    return createLiveMarketResearchTools(tavilyKey, placesKey, fetchImpl);
  }

  if (isProduction) {
    throw new MarketResearchToolError('MARKET_RESEARCH_NOT_CONFIGURED');
  }

  return createStubMarketResearchTools();
}
