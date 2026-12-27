import { describe, expect, it } from 'vitest';
import { enrichmentChangeSummary } from './ai-enrichment-summary';

describe('enrichmentChangeSummary', () => {
  it('returns Turkish summary for Turkish locale', () => {
    expect(enrichmentChangeSummary('tr')).toBe('YZ sentezi uygulandı');
  });

  it('returns English summary for English locale', () => {
    expect(enrichmentChangeSummary('en')).toBe('AI enrichment applied');
  });

  it('falls back to Turkish for unknown locale values', () => {
    expect(enrichmentChangeSummary('de')).toBe('YZ sentezi uygulandı');
  });
});
