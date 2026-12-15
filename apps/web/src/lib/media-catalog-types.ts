export type MediaCatalogSubtype = 'movie' | 'series' | 'book';
export type MediaCatalogSource = 'tmdb' | 'google_books' | 'openlibrary';
export type MediaCatalogMode = 'auto' | 'stub' | 'live';

export interface MediaCatalogCandidate {
  source: MediaCatalogSource;
  externalId: string;
  subtype: MediaCatalogSubtype;
  title: string;
  creator: string | null;
  year: number | null;
  summary: string | null;
  coverUrl: string | null;
  rating: number | null;
  sourceUrl: string | null;
  providers: string[];
}

export type MediaCatalogSearchErrorCode =
  | 'INVALID_QUERY'
  | 'UNAUTHENTICATED'
  | 'PROVIDER_NOT_CONFIGURED'
  | 'SEARCH_FAILED';

export type MediaCatalogSearchResult =
  | {
      status: 'success';
      candidates: MediaCatalogCandidate[];
      usedStub: boolean;
      mode: MediaCatalogMode;
    }
  | { status: 'error'; code: MediaCatalogSearchErrorCode };

export type AddCatalogMediaErrorCode =
  | 'INVALID_REQUEST'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'INSERT_FAILED';

export type AddCatalogMediaResult =
  | { status: 'success'; nodeId: string }
  | { status: 'error'; code: AddCatalogMediaErrorCode };
