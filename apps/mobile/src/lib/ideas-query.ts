export const MOBILE_IDEA_PAGE_SIZE = 30;
const MAX_SEARCH_LENGTH = 100;

/** Normalizes user-entered idea search text before sending it to the DB. */
export function normalizeIdeaSearchQuery(value: string | null | undefined): string {
  return (value ?? '').replace(/\s+/g, ' ').trim().slice(0, MAX_SEARCH_LENGTH);
}

/** A page is full only when another page may exist. */
export function hasMoreIdeaPage(rowCount: number, pageSize: number = MOBILE_IDEA_PAGE_SIZE): boolean {
  return rowCount >= pageSize;
}
