import {
  buildCatalogQuery,
  buildStubCandidates,
  catalogCandidateKey,
  normalizeCatalogRating,
  resolveCatalogMode,
  sanitizeCatalogCandidate,
  sanitizeCatalogCoverUrl,
  sanitizeCatalogSourceUrl,
  sanitizeCatalogSummary,
} from './media-catalog';
import type {
  MediaCatalogCandidate,
  MediaCatalogMode,
  MediaCatalogSubtype,
} from './media-catalog-types';

export type CatalogFetch = (input: string, init?: RequestInit) => Promise<Response>;

export type MediaCatalogErrorCode = 'INVALID_QUERY' | 'NOT_CONFIGURED' | 'FETCH_FAILED';

export class MediaCatalogError extends Error {
  readonly code: MediaCatalogErrorCode;

  constructor(code: MediaCatalogErrorCode) {
    super(code);
    this.name = 'MediaCatalogError';
    this.code = code;
  }
}

const FETCH_TIMEOUT_MS = 8000;
const MAX_RESULTS_PER_SOURCE = 4;
const MAX_COMBINED_RESULTS = 8;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

async function fetchJson(url: string, fetchImpl: CatalogFetch): Promise<unknown> {
  let response: Response;
  try {
    response = await fetchImpl(url, {
      headers: { accept: 'application/json' },
      cache: 'no-store',
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });
  } catch {
    throw new MediaCatalogError('FETCH_FAILED');
  }

  if (!response.ok) {
    throw new MediaCatalogError('FETCH_FAILED');
  }

  try {
    return (await response.json()) as unknown;
  } catch {
    throw new MediaCatalogError('FETCH_FAILED');
  }
}

function stringValue(value: unknown): string | null {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function numberValue(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function yearFromDate(value: unknown): number | null {
  const text = stringValue(value);
  if (!text || text.length < 4) {
    return null;
  }
  const year = Number(text.slice(0, 4));
  if (!Number.isInteger(year) || year < 1000 || year > 2200) {
    return null;
  }
  return year;
}

function firstString(value: unknown): string | null {
  if (typeof value === 'string') {
    return value;
  }
  if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === 'string' && item.trim()) {
        return item;
      }
    }
  }
  return null;
}

function finalizeCandidate(input: unknown): MediaCatalogCandidate | null {
  return sanitizeCatalogCandidate(input);
}

async function fetchTmdbDetail(
  kind: 'movie' | 'tv',
  id: string,
  apiKey: string,
  fetchImpl: CatalogFetch,
): Promise<Record<string, unknown> | null> {
  const params = new URLSearchParams({
    api_key: apiKey,
    language: 'tr-TR',
    append_to_response: 'credits,watch/providers',
  });
  try {
    const detail = await fetchJson(
      `https://api.themoviedb.org/3/${kind}/${id}?${params.toString()}`,
      fetchImpl,
    );
    return isRecord(detail) ? detail : null;
  } catch {
    return null;
  }
}

function tmdbProviders(detail: Record<string, unknown> | null): string[] {
  if (!detail) {
    return [];
  }
  const watch = detail['watch/providers'];
  if (!isRecord(watch) || !isRecord(watch.results)) {
    return [];
  }
  const region = watch.results.TR;
  if (!isRecord(region)) {
    return [];
  }

  const names: string[] = [];
  for (const key of ['flatrate', 'free', 'ads', 'rent', 'buy'] as const) {
    const entries = region[key];
    if (!Array.isArray(entries)) {
      continue;
    }
    for (const entry of entries) {
      if (isRecord(entry)) {
        const name = stringValue(entry.provider_name);
        if (name && !names.includes(name) && names.length < 5) {
          names.push(name);
        }
      }
    }
  }
  return names;
}

function tmdbCreator(detail: Record<string, unknown> | null, subtype: MediaCatalogSubtype): string | null {
  if (!detail) {
    return null;
  }
  if (subtype === 'series' && Array.isArray(detail.created_by)) {
    for (const creator of detail.created_by) {
      if (isRecord(creator)) {
        const name = stringValue(creator.name);
        if (name) {
          return name;
        }
      }
    }
  }
  const credits = detail.credits;
  if (isRecord(credits) && Array.isArray(credits.crew)) {
    for (const member of credits.crew) {
      if (isRecord(member) && member.job === 'Director') {
        const name = stringValue(member.name);
        if (name) {
          return name;
        }
      }
    }
  }
  return null;
}

async function searchTmdbLive(
  query: string,
  apiKey: string,
  fetchImpl: CatalogFetch,
): Promise<MediaCatalogCandidate[]> {
  const params = new URLSearchParams({
    api_key: apiKey,
    language: 'tr-TR',
    query,
    include_adult: 'false',
    page: '1',
  });
  const data = await fetchJson(
    `https://api.themoviedb.org/3/search/multi?${params.toString()}`,
    fetchImpl,
  );
  if (!isRecord(data) || !Array.isArray(data.results)) {
    return [];
  }

  const items = data.results
    .filter((item): item is Record<string, unknown> => {
      if (!isRecord(item)) {
        return false;
      }
      return item.media_type === 'movie' || item.media_type === 'tv';
    })
    .slice(0, MAX_RESULTS_PER_SOURCE);

  const candidates = await Promise.all(
    items.map(async (item) => {
      const subtype: MediaCatalogSubtype = item.media_type === 'tv' ? 'series' : 'movie';
      const kind = subtype === 'series' ? 'tv' : 'movie';
      const id = typeof item.id === 'number' ? String(item.id) : '';
      if (!/^\d+$/.test(id)) {
        return null;
      }

      const detail = await fetchTmdbDetail(kind, id, apiKey, fetchImpl);
      const title =
        stringValue(detail?.title) ??
        stringValue(detail?.name) ??
        stringValue(item.title) ??
        stringValue(item.name) ??
        stringValue(item.original_title) ??
        stringValue(item.original_name);
      if (!title) {
        return null;
      }

      const date = stringValue(detail?.release_date) ??
        stringValue(detail?.first_air_date) ??
        stringValue(item.release_date) ??
        stringValue(item.first_air_date);
      const posterPath = stringValue(detail?.poster_path) ?? stringValue(item.poster_path);
      const overview =
        sanitizeCatalogSummary(detail?.overview) ?? sanitizeCatalogSummary(item.overview);
      const rating = normalizeCatalogRating(
        numberValue(detail?.vote_average) ?? numberValue(item.vote_average),
        10,
      );

      return finalizeCandidate({
        source: 'tmdb',
        externalId: id,
        subtype,
        title,
        creator: tmdbCreator(detail, subtype),
        year: date ? yearFromDate(date) : null,
        summary: overview,
        coverUrl: posterPath
          ? sanitizeCatalogCoverUrl(`https://image.tmdb.org/t/p/w500${posterPath}`, 'tmdb')
          : null,
        rating,
        sourceUrl: `https://www.themoviedb.org/${kind}/${id}`,
        providers: tmdbProviders(detail),
      });
    }),
  );

  return candidates.filter((candidate): candidate is MediaCatalogCandidate => candidate !== null);
}

async function searchGoogleBooksLive(
  query: string,
  env: Record<string, string | undefined>,
  fetchImpl: CatalogFetch,
): Promise<MediaCatalogCandidate[]> {
  const params = new URLSearchParams({
    q: query,
    maxResults: String(MAX_RESULTS_PER_SOURCE),
    printType: 'books',
  });
  const apiKey = env.GOOGLE_BOOKS_API_KEY?.trim();
  if (apiKey) {
    params.set('key', apiKey);
  }

  const data = await fetchJson(
    `https://www.googleapis.com/books/v1/volumes?${params.toString()}`,
    fetchImpl,
  );
  if (!isRecord(data) || !Array.isArray(data.items)) {
    return [];
  }

  const candidates: MediaCatalogCandidate[] = [];
  for (const item of data.items.slice(0, MAX_RESULTS_PER_SOURCE)) {
    if (!isRecord(item) || !isRecord(item.volumeInfo)) {
      continue;
    }
    const info = item.volumeInfo;
    const externalId = stringValue(item.id);
    const title = stringValue(info.title);
    if (!externalId || !title) {
      continue;
    }

    const authors = Array.isArray(info.authors)
      ? info.authors
          .filter((author): author is string => typeof author === 'string' && author.trim().length > 0)
          .map((author) => author.trim())
          .slice(0, 3)
          .join(', ')
      : null;
    const imageLinks = isRecord(info.imageLinks) ? info.imageLinks : null;
    const cover =
      stringValue(imageLinks?.thumbnail) ?? stringValue(imageLinks?.smallThumbnail);
    const infoLink = stringValue(info.infoLink) ?? `https://books.google.com/books?id=${externalId}`;

    const candidate = finalizeCandidate({
      source: 'google_books',
      externalId,
      subtype: 'book',
      title,
      creator: authors,
      year: yearFromDate(info.publishedDate),
      summary: sanitizeCatalogSummary(info.description),
      coverUrl: cover ? sanitizeCatalogCoverUrl(cover, 'google_books') : null,
      rating: normalizeCatalogRating(numberValue(info.averageRating), 5),
      sourceUrl: sanitizeCatalogSourceUrl(infoLink, 'google_books'),
      providers: [],
    });
    if (candidate) {
      candidates.push(candidate);
    }
  }

  return candidates;
}

async function fetchOpenLibraryDescription(
  key: string,
  fetchImpl: CatalogFetch,
): Promise<string | null> {
  try {
    const detail = await fetchJson(`https://openlibrary.org${key}.json`, fetchImpl);
    if (!isRecord(detail)) {
      return null;
    }
    const description = detail.description;
    if (typeof description === 'string') {
      return description;
    }
    if (isRecord(description)) {
      return stringValue(description.value);
    }
    return null;
  } catch {
    return null;
  }
}

async function searchOpenLibraryLive(
  query: string,
  fetchImpl: CatalogFetch,
): Promise<MediaCatalogCandidate[]> {
  const params = new URLSearchParams({
    q: query,
    limit: String(MAX_RESULTS_PER_SOURCE),
    fields:
      'key,title,author_name,first_publish_year,cover_i,ratings_average,first_sentence',
  });
  const data = await fetchJson(
    `https://openlibrary.org/search.json?${params.toString()}`,
    fetchImpl,
  );
  if (!isRecord(data) || !Array.isArray(data.docs)) {
    return [];
  }

  const docs = data.docs
    .filter((doc): doc is Record<string, unknown> => isRecord(doc))
    .filter((doc) => typeof doc.key === 'string' && /^\/works\/OL[A-Za-z0-9]+W$/.test(doc.key))
    .slice(0, MAX_RESULTS_PER_SOURCE);

  const candidates = await Promise.all(
    docs.map(async (doc) => {
      const key = doc.key as string;
      const title = stringValue(doc.title);
      if (!title) {
        return null;
      }

      const description = await fetchOpenLibraryDescription(key, fetchImpl);
      const authors = Array.isArray(doc.author_name)
        ? doc.author_name
            .filter((author): author is string => typeof author === 'string' && author.trim().length > 0)
            .map((author) => author.trim())
            .slice(0, 3)
            .join(', ')
        : null;
      const coverId = numberValue(doc.cover_i);
      const firstSentence = firstString(doc.first_sentence);
      const year = numberValue(doc.first_publish_year);

      return finalizeCandidate({
        source: 'openlibrary',
        externalId: key,
        subtype: 'book',
        title,
        creator: authors,
        year: year !== null && Number.isInteger(year) ? year : null,
        summary: sanitizeCatalogSummary(description ?? firstSentence),
        coverUrl:
          coverId !== null
            ? sanitizeCatalogCoverUrl(`https://covers.openlibrary.org/b/id/${coverId}-L.jpg`, 'openlibrary')
            : null,
        rating: normalizeCatalogRating(numberValue(doc.ratings_average), 5),
        sourceUrl: `https://openlibrary.org${key}`,
        providers: [],
      });
    }),
  );

  return candidates.filter((candidate): candidate is MediaCatalogCandidate => candidate !== null);
}

async function searchBooksLive(
  query: string,
  env: Record<string, string | undefined>,
  fetchImpl: CatalogFetch,
): Promise<MediaCatalogCandidate[]> {
  let googleError: unknown = null;
  try {
    const googleResults = await searchGoogleBooksLive(query, env, fetchImpl);
    if (googleResults.length > 0) {
      return googleResults;
    }
  } catch (error) {
    googleError = error;
  }

  try {
    const openLibraryResults = await searchOpenLibraryLive(query, fetchImpl);
    if (openLibraryResults.length > 0) {
      return openLibraryResults;
    }
  } catch (error) {
    throw error instanceof MediaCatalogError ? error : new MediaCatalogError('FETCH_FAILED');
  }

  if (googleError instanceof MediaCatalogError) {
    throw googleError;
  }
  if (googleError) {
    throw new MediaCatalogError('FETCH_FAILED');
  }
  return [];
}

export async function searchMediaCatalog(params: {
  query: unknown;
  env?: Record<string, string | undefined>;
  fetchImpl?: CatalogFetch;
}): Promise<{
  candidates: MediaCatalogCandidate[];
  usedStub: boolean;
  mode: MediaCatalogMode;
}> {
  const query = buildCatalogQuery(params.query);
  if (!query) {
    throw new MediaCatalogError('INVALID_QUERY');
  }

  const env = params.env ?? process.env;
  const fetchImpl: CatalogFetch = params.fetchImpl ?? ((input, init) => fetch(input, init));
  const mode = resolveCatalogMode(env);
  const isProduction = (env.NODE_ENV ?? process.env.NODE_ENV) === 'production';
  const tmdbKey = env.TMDB_API_KEY?.trim() ?? '';

  if (mode === 'stub') {
    if (isProduction) {
      throw new MediaCatalogError('NOT_CONFIGURED');
    }
    return { candidates: buildStubCandidates(query), usedStub: true, mode };
  }

  if (isProduction && !tmdbKey) {
    throw new MediaCatalogError('NOT_CONFIGURED');
  }

  const candidates: MediaCatalogCandidate[] = [];
  let usedStub = false;

  if (tmdbKey) {
    try {
      candidates.push(...(await searchTmdbLive(query, tmdbKey, fetchImpl)));
    } catch (error) {
      if (mode === 'live' || isProduction) {
        throw error instanceof MediaCatalogError ? error : new MediaCatalogError('FETCH_FAILED');
      }
      usedStub = true;
      candidates.push(...buildStubCandidates(query).filter((item) => item.subtype !== 'book'));
    }
  } else if (mode === 'auto') {
    usedStub = true;
    candidates.push(...buildStubCandidates(query).filter((item) => item.subtype !== 'book'));
  } else {
    throw new MediaCatalogError('NOT_CONFIGURED');
  }

  try {
    candidates.push(...(await searchBooksLive(query, env, fetchImpl)));
  } catch (error) {
    if (mode === 'live' || isProduction) {
      throw error instanceof MediaCatalogError ? error : new MediaCatalogError('FETCH_FAILED');
    }
    usedStub = true;
    candidates.push(...buildStubCandidates(query).filter((item) => item.subtype === 'book'));
  }

  const seen = new Set<string>();
  const deduped: MediaCatalogCandidate[] = [];
  for (const candidate of candidates) {
    const key = catalogCandidateKey(candidate);
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    deduped.push(candidate);
  }

  return {
    candidates: deduped.slice(0, MAX_COMBINED_RESULTS),
    usedStub,
    mode,
  };
}
