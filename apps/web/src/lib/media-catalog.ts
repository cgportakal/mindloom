import type {
  MediaCatalogCandidate,
  MediaCatalogMode,
  MediaCatalogSource,
  MediaCatalogSubtype,
} from './media-catalog-types';

export const CATALOG_QUERY_MIN_LENGTH = 2;
export const CATALOG_QUERY_MAX_LENGTH = 120;
export const CATALOG_SUMMARY_MAX_LENGTH = 2000;
export const CATALOG_TITLE_MAX_LENGTH = 200;
export const CATALOG_CREATOR_MAX_LENGTH = 200;

const SOURCE_SUBTYPES: Record<MediaCatalogSource, MediaCatalogSubtype[]> = {
  tmdb: ['movie', 'series'],
  google_books: ['book'],
  openlibrary: ['book'],
};

const COVER_HOSTS: Record<MediaCatalogSource, string[]> = {
  tmdb: ['image.tmdb.org'],
  google_books: ['books.google.com', 'books.googleusercontent.com', 'covers.openlibrary.org'],
  openlibrary: ['covers.openlibrary.org'],
};

const SOURCE_HOSTS: Record<MediaCatalogSource, string[]> = {
  tmdb: ['www.themoviedb.org', 'themoviedb.org'],
  google_books: ['books.google.com', 'www.books.google.com'],
  openlibrary: ['openlibrary.org', 'www.openlibrary.org'],
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function stripControlChars(value: string, keepLineBreaks: boolean): string {
  let output = '';
  for (const char of value) {
    const code = char.charCodeAt(0);
    if (code === 0x7f || (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d)) {
      continue;
    }
    if (code === 0x0d || code === 0x0a) {
      output += keepLineBreaks ? '\n' : ' ';
      continue;
    }
    if (code === 0x09) {
      output += keepLineBreaks ? '\t' : ' ';
      continue;
    }
    output += char;
  }
  return output;
}

export function buildCatalogQuery(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }

  const normalized = stripControlChars(raw, false).replace(/\s+/g, ' ').trim();
  if (
    normalized.length < CATALOG_QUERY_MIN_LENGTH ||
    normalized.length > CATALOG_QUERY_MAX_LENGTH
  ) {
    return null;
  }

  return normalized;
}

export function resolveCatalogMode(
  env: Record<string, string | undefined> = process.env,
): MediaCatalogMode {
  const value = (env.MEDIA_CATALOG_PROVIDER ?? '').trim().toLowerCase();
  if (value === 'stub' || value === 'live') {
    return value;
  }
  return 'auto';
}

export function normalizeCatalogRating(
  value: unknown,
  sourceScale: 5 | 10 = 10,
): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) {
    return null;
  }

  const scaled = sourceScale === 5 ? value * 2 : value;
  const clamped = Math.min(10, Math.max(0, scaled));
  return Math.round(clamped * 100) / 100;
}

function sanitizeUrl(
  raw: unknown,
  source: MediaCatalogSource,
  allowedHosts: string[],
  maxLength: number,
): string | null {
  if (typeof raw !== 'string') {
    return null;
  }

  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > maxLength) {
    return null;
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  if (url.username || url.password) {
    return null;
  }
  if (url.protocol === 'http:') {
    url.protocol = 'https:';
  }
  if (url.protocol !== 'https:') {
    return null;
  }
  if (!allowedHosts.includes(url.hostname.toLowerCase())) {
    return null;
  }

  // Keep only source-agnostic safe URL shape; source param is validated by caller.
  void source;
  return url.toString();
}

export function sanitizeCatalogCoverUrl(
  raw: unknown,
  source: MediaCatalogSource,
): string | null {
  return sanitizeUrl(raw, source, COVER_HOSTS[source], 600);
}

export function sanitizeCatalogSourceUrl(
  raw: unknown,
  source: MediaCatalogSource,
): string | null {
  return sanitizeUrl(raw, source, SOURCE_HOSTS[source], 600);
}

export function sanitizeCatalogSummary(raw: unknown): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const normalized = stripControlChars(raw, true)
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  if (!normalized) {
    return null;
  }
  return normalized.slice(0, CATALOG_SUMMARY_MAX_LENGTH).trimEnd();
}

function sanitizeText(raw: unknown, maxLength: number): string | null {
  if (typeof raw !== 'string') {
    return null;
  }
  const trimmed = raw.replace(/\s+/g, ' ').trim();
  if (!trimmed) {
    return null;
  }
  return trimmed.slice(0, maxLength);
}

function isValidExternalId(source: MediaCatalogSource, externalId: string): boolean {
  if (source === 'openlibrary') {
    return /^\/works\/OL[A-Za-z0-9]+W$/.test(externalId);
  }
  return /^[A-Za-z0-9_-]{2,64}$/.test(externalId);
}

export function sanitizeCatalogCandidate(input: unknown): MediaCatalogCandidate | null {
  if (!isRecord(input)) {
    return null;
  }

  const source = input.source;
  const subtype = input.subtype;
  if (
    source !== 'tmdb' &&
    source !== 'google_books' &&
    source !== 'openlibrary'
  ) {
    return null;
  }
  if (subtype !== 'movie' && subtype !== 'series' && subtype !== 'book') {
    return null;
  }
  if (!SOURCE_SUBTYPES[source].includes(subtype)) {
    return null;
  }
  if (typeof input.externalId !== 'string' || !isValidExternalId(source, input.externalId)) {
    return null;
  }

  const title = sanitizeText(input.title, CATALOG_TITLE_MAX_LENGTH);
  if (!title) {
    return null;
  }

  const creator = sanitizeText(input.creator, CATALOG_CREATOR_MAX_LENGTH);
  const summary = sanitizeCatalogSummary(input.summary);

  let year: number | null = null;
  if (typeof input.year === 'number' && Number.isInteger(input.year)) {
    if (input.year >= 1000 && input.year <= 2200) {
      year = input.year;
    }
  }

  let rating: number | null = null;
  if (typeof input.rating === 'number' && Number.isFinite(input.rating)) {
    if (input.rating >= 0 && input.rating <= 10) {
      rating = Math.round(input.rating * 100) / 100;
    }
  }

  const providers: string[] = [];
  if (Array.isArray(input.providers)) {
    for (const provider of input.providers) {
      const text = sanitizeText(provider, 60);
      if (text && !providers.includes(text) && providers.length < 5) {
        providers.push(text);
      }
    }
  }

  return {
    source,
    externalId: input.externalId,
    subtype,
    title,
    creator,
    year,
    summary,
    coverUrl: sanitizeCatalogCoverUrl(input.coverUrl, source),
    rating,
    sourceUrl: sanitizeCatalogSourceUrl(input.sourceUrl, source),
    providers,
  };
}

function stableHash(value: string): number {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

export function buildStubCandidates(query: string): MediaCatalogCandidate[] {
  const hash = stableHash(query.toLowerCase());
  const movieYear = 2000 + (hash % 20);
  const bookYear = 1990 + (hash % 25);
  const movieRating = Math.round((7.5 + (hash % 20) / 10) * 100) / 100;
  const bookRating = Math.round((7 + (hash % 18) / 10) * 100) / 100;

  return [
    {
      source: 'tmdb',
      externalId: `stub-movie-${hash}`,
      subtype: 'movie',
      title: query,
      creator: 'Stub Yönetmen',
      year: movieYear,
      summary: `"${query}" için yerel stub film kartı. Harici TMDB anahtarı tanımlandığında gerçek afiş, yönetmen ve özet alınır.`,
      coverUrl: null,
      rating: movieRating,
      sourceUrl: null,
      providers: ['Stub Yayın'],
    },
    {
      source: 'openlibrary',
      externalId: `/works/OLSTUB${hash}W`,
      subtype: 'book',
      title: query,
      creator: 'Stub Yazar',
      year: bookYear,
      summary: `"${query}" için yerel stub kitap kartı. Canlı Google Books veya OpenLibrary yanıtı alınamadığında demo verisi kullanılır.`,
      coverUrl: null,
      rating: bookRating,
      sourceUrl: null,
      providers: [],
    },
  ];
}

export function catalogCandidateKey(candidate: {
  source: string;
  externalId: string;
}): string {
  return `${candidate.source}:${candidate.externalId}`;
}
