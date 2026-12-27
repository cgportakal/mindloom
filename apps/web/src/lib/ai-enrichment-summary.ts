export type EnrichmentLocale = 'tr' | 'en';

/** Locale-aware change summary for the version committed by AI enrichment. */
export function enrichmentChangeSummary(locale: EnrichmentLocale | string): string {
  return locale === 'en' ? 'AI enrichment applied' : 'YZ sentezi uygulandı';
}
