import { describe, expect, it, vi } from 'vitest';
import {
  buildCatalogQuery,
  buildStubCandidates,
  catalogCandidateKey,
  normalizeCatalogRating,
  resolveCatalogMode,
  sanitizeCatalogCandidate,
} from './media-catalog';
import {
  MediaCatalogError,
  searchMediaCatalog,
  type CatalogFetch,
} from './media-catalog-tools';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });
}

describe('media catalog helpers', () => {
  it('normalizes and validates search queries', () => {
    expect(buildCatalogQuery('  Inception   film ')).toBe('Inception film');
    expect(buildCatalogQuery('a')).toBeNull();
    expect(buildCatalogQuery('x'.repeat(121))).toBeNull();
    expect(buildCatalogQuery('In\u0000ception')).toBe('Inception');
    expect(buildCatalogQuery(123)).toBeNull();
  });

  it('resolves provider mode with auto default', () => {
    expect(resolveCatalogMode({})).toBe('auto');
    expect(resolveCatalogMode({ MEDIA_CATALOG_PROVIDER: 'stub' })).toBe('stub');
    expect(resolveCatalogMode({ MEDIA_CATALOG_PROVIDER: ' LIVE ' })).toBe('live');
    expect(resolveCatalogMode({ MEDIA_CATALOG_PROVIDER: 'weird' })).toBe('auto');
  });

  it('normalizes ratings from 5 and 10 scales', () => {
    expect(normalizeCatalogRating(8.367, 10)).toBe(8.37);
    expect(normalizeCatalogRating(4.5, 5)).toBe(9);
    expect(normalizeCatalogRating(20, 10)).toBe(10);
    expect(normalizeCatalogRating(0, 10)).toBeNull();
    expect(normalizeCatalogRating(null, 10)).toBeNull();
    expect(normalizeCatalogRating(Number.NaN, 10)).toBeNull();
  });

  it('sanitizes catalog candidates and rejects unsafe URLs', () => {
    const valid = sanitizeCatalogCandidate({
      source: 'tmdb',
      externalId: '27205',
      subtype: 'movie',
      title: '  Inception  ',
      creator: 'Christopher Nolan',
      year: 2010,
      summary: 'Rüyalara giren hırsız.',
      coverUrl: 'http://image.tmdb.org/t/p/w500/poster.jpg',
      rating: 8.36,
      sourceUrl: 'https://www.themoviedb.org/movie/27205',
      providers: ['Netflix', 'Netflix', 'MUBI', 'x'.repeat(80), 'p4', 'p5', 'p6'],
    });

    expect(valid).not.toBeNull();
    expect(valid).toMatchObject({
      source: 'tmdb',
      subtype: 'movie',
      title: 'Inception',
      coverUrl: 'https://image.tmdb.org/t/p/w500/poster.jpg',
      rating: 8.36,
    });
    expect(valid?.providers).toHaveLength(5);

    expect(
      sanitizeCatalogCandidate({
        source: 'tmdb',
        externalId: '27205',
        subtype: 'book',
        title: 'Wrong type',
      }),
    ).toBeNull();
    expect(
      sanitizeCatalogCandidate({
        source: 'tmdb',
        externalId: 'not valid id!/../',
        subtype: 'movie',
        title: 'Bad id',
      }),
    ).toBeNull();
    expect(
      sanitizeCatalogCandidate({
        source: 'openlibrary',
        externalId: '/works/OL123W',
        subtype: 'book',
        title: 'Kitap',
        coverUrl: 'https://evil.example/cover.jpg',
        sourceUrl: 'https://evil.example/work',
        summary: 'a'.repeat(2500),
        rating: 50,
      }),
    ).toMatchObject({
      coverUrl: null,
      sourceUrl: null,
      rating: null,
    });
  });

  it('builds deterministic stub candidates with movie and book types', () => {
    const first = buildStubCandidates('Inception');
    const second = buildStubCandidates('Inception');
    expect(first).toEqual(second);
    expect(first.map((item) => item.subtype).sort()).toEqual(['book', 'movie']);
    expect(first.every((item) => item.title === 'Inception')).toBe(true);
    expect(first[0]?.externalId).toMatch(/^stub-movie-\d+$/);
    expect(first[1]?.externalId).toMatch(/^\/works\/OLSTUB\d+W$/);
    expect(catalogCandidateKey(first[0]!)).toContain('tmdb:stub-movie-');
  });
});

describe('searchMediaCatalog', () => {
  it('returns stub candidates in stub mode without network calls', async () => {
    const fetchImpl = vi.fn<CatalogFetch>();
    const result = await searchMediaCatalog({
      query: 'Inception',
      env: { MEDIA_CATALOG_PROVIDER: 'stub' },
      fetchImpl,
    });
    expect(fetchImpl).not.toHaveBeenCalled();
    expect(result.usedStub).toBe(true);
    expect(result.candidates).toHaveLength(2);
  });

  it('uses live Google Books for books in auto mode when TMDB key is absent', async () => {
    const fetchImpl = vi.fn<CatalogFetch>(async (url) => {
      if (url.startsWith('https://www.googleapis.com/books/v1/volumes')) {
        return jsonResponse({
          items: [
            {
              id: 'book-1',
              volumeInfo: {
                title: 'Sefiller',
                authors: ['Victor Hugo'],
                publishedDate: '1862',
                description: 'Bir dönemin destanı.',
                averageRating: 4.5,
                imageLinks: { thumbnail: 'http://books.google.com/books/content?id=book-1' },
                infoLink: 'https://books.google.com/books?id=book-1',
              },
            },
          ],
        });
      }
      throw new Error(`unexpected ${url}`);
    });

    const result = await searchMediaCatalog({
      query: 'Sefiller',
      env: { MEDIA_CATALOG_PROVIDER: 'auto' },
      fetchImpl,
    });

    expect(result.usedStub).toBe(true);
    const movie = result.candidates.find((item) => item.subtype === 'movie');
    const book = result.candidates.find((item) => item.subtype === 'book');
    expect(movie?.creator).toBe('Stub Yönetmen');
    expect(book).toMatchObject({
      source: 'google_books',
      externalId: 'book-1',
      subtype: 'book',
      title: 'Sefiller',
      creator: 'Victor Hugo',
      year: 1862,
      summary: 'Bir dönemin destanı.',
      rating: 9,
      coverUrl: 'https://books.google.com/books/content?id=book-1',
    });
  });

  it('falls back to OpenLibrary when Google Books fails', async () => {
    const fetchImpl = vi.fn<CatalogFetch>(async (url) => {
      if (url.startsWith('https://www.googleapis.com/books/v1/volumes')) {
        return jsonResponse({}, 429);
      }
      if (url.startsWith('https://openlibrary.org/search.json')) {
        return jsonResponse({
          docs: [
            {
              key: '/works/OL123W',
              title: 'Sefiller',
              author_name: ['Victor Hugo', 'Çevirmen'],
              first_publish_year: 1862,
              cover_i: 456,
              ratings_average: 4,
            },
          ],
        });
      }
      if (url === 'https://openlibrary.org/works/OL123W.json') {
        return jsonResponse({
          description: { value: 'OpenLibrary özeti.' },
        });
      }
      throw new Error(`unexpected ${url}`);
    });

    const result = await searchMediaCatalog({
      query: 'Sefiller',
      env: { MEDIA_CATALOG_PROVIDER: 'auto' },
      fetchImpl,
    });

    const book = result.candidates.find((item) => item.source === 'openlibrary');
    expect(book).toMatchObject({
      externalId: '/works/OL123W',
      title: 'Sefiller',
      creator: 'Victor Hugo, Çevirmen',
      year: 1862,
      summary: 'OpenLibrary özeti.',
      rating: 8,
      coverUrl: 'https://covers.openlibrary.org/b/id/456-L.jpg',
      sourceUrl: 'https://openlibrary.org/works/OL123W',
    });
  });

  it('maps TMDB search details with director, creators and providers in live mode', async () => {
    const fetchImpl = vi.fn<CatalogFetch>(async (url) => {
      if (url.startsWith('https://api.themoviedb.org/3/search/multi')) {
        return jsonResponse({
          results: [
            {
              media_type: 'movie',
              id: 27205,
              title: 'Inception',
              overview: 'Search overview',
              vote_average: 8.3,
              release_date: '2010-07-15',
              poster_path: '/poster.jpg',
            },
            {
              media_type: 'tv',
              id: 1396,
              name: 'Breaking Bad',
              first_air_date: '2008-01-20',
              vote_average: 9.5,
            },
            { media_type: 'person', id: 1, name: 'Someone' },
          ],
        });
      }
      if (url.startsWith('https://api.themoviedb.org/3/movie/27205')) {
        return jsonResponse({
          title: 'Inception',
          overview: 'Rüya içinde rüya.',
          vote_average: 8.4,
          release_date: '2010-07-15',
          poster_path: '/poster.jpg',
          credits: { crew: [{ job: 'Director', name: 'Christopher Nolan' }] },
          'watch/providers': {
            results: { TR: { flatrate: [{ provider_name: 'Netflix' }] } },
          },
        });
      }
      if (url.startsWith('https://api.themoviedb.org/3/tv/1396')) {
        return jsonResponse({
          name: 'Breaking Bad',
          overview: 'Kimya öğretmeni.',
          vote_average: 9.5,
          first_air_date: '2008-01-20',
          created_by: [{ name: 'Vince Gilligan' }],
        });
      }
      if (url.startsWith('https://www.googleapis.com/books/v1/volumes')) {
        return jsonResponse({ items: [] });
      }
      if (url.startsWith('https://openlibrary.org/search.json')) {
        return jsonResponse({ docs: [] });
      }
      throw new Error(`unexpected ${url}`);
    });

    const result = await searchMediaCatalog({
      query: 'Inception',
      env: { MEDIA_CATALOG_PROVIDER: 'live', TMDB_API_KEY: 'tmdb-key' },
      fetchImpl,
    });

    expect(result.usedStub).toBe(false);
    const movie = result.candidates.find((item) => item.subtype === 'movie');
    const series = result.candidates.find((item) => item.subtype === 'series');
    expect(movie).toMatchObject({
      source: 'tmdb',
      externalId: '27205',
      title: 'Inception',
      creator: 'Christopher Nolan',
      year: 2010,
      summary: 'Rüya içinde rüya.',
      rating: 8.4,
      coverUrl: 'https://image.tmdb.org/t/p/w500/poster.jpg',
      sourceUrl: 'https://www.themoviedb.org/movie/27205',
      providers: ['Netflix'],
    });
    expect(series).toMatchObject({
      subtype: 'series',
      creator: 'Vince Gilligan',
      year: 2008,
      sourceUrl: 'https://www.themoviedb.org/tv/1396',
    });
  });

  it('rejects invalid queries and unconfigured live mode', async () => {
    await expect(
      searchMediaCatalog({ query: 'a', env: { MEDIA_CATALOG_PROVIDER: 'stub' } }),
    ).rejects.toMatchObject({ code: 'INVALID_QUERY' });

    const error = await searchMediaCatalog({
      query: 'Inception',
      env: { MEDIA_CATALOG_PROVIDER: 'live' },
      fetchImpl: vi.fn<CatalogFetch>(),
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(MediaCatalogError);
    expect((error as MediaCatalogError).code).toBe('NOT_CONFIGURED');
  });
});
