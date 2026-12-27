import { describe, expect, it } from 'vitest';
import {
  MOBILE_IDEA_PAGE_SIZE,
  hasMoreIdeaPage,
  normalizeIdeaSearchQuery,
} from './ideas-query';

describe('normalizeIdeaSearchQuery', () => {
  it('trims and collapses whitespace', () => {
    expect(normalizeIdeaSearchQuery('   vegan   kafe  ')).toBe('vegan kafe');
  });

  it('caps overly long search text', () => {
    expect(normalizeIdeaSearchQuery('a'.repeat(250))).toHaveLength(100);
  });

  it('handles missing values', () => {
    expect(normalizeIdeaSearchQuery(undefined)).toBe('');
    expect(normalizeIdeaSearchQuery(null)).toBe('');
  });
});

describe('hasMoreIdeaPage', () => {
  it('treats a full page as potentially having more rows', () => {
    expect(hasMoreIdeaPage(MOBILE_IDEA_PAGE_SIZE)).toBe(true);
    expect(hasMoreIdeaPage(30, 30)).toBe(true);
  });

  it('treats an undersized page as the end of the list', () => {
    expect(hasMoreIdeaPage(MOBILE_IDEA_PAGE_SIZE - 1)).toBe(false);
    expect(hasMoreIdeaPage(0, 30)).toBe(false);
  });
});
