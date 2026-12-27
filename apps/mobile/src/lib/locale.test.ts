import { describe, expect, it } from 'vitest';
import { formatMobileDateTime, mobileLocaleTag, resolveMobileLocale } from './locale';

describe('resolveMobileLocale', () => {
  it('prefers an explicit supported preference', () => {
    expect(resolveMobileLocale('en', 'tr')).toBe('en');
    expect(resolveMobileLocale('tr', 'en')).toBe('tr');
  });

  it('falls back to the device language', () => {
    expect(resolveMobileLocale(null, 'en-US')).toBe('en');
    expect(resolveMobileLocale(undefined, 'tr-TR')).toBe('tr');
    expect(resolveMobileLocale('de', 'en-GB')).toBe('en');
  });

  it('defaults to Turkish for unsupported inputs', () => {
    expect(resolveMobileLocale(null, null)).toBe('tr');
    expect(resolveMobileLocale('de', 'fr-FR')).toBe('tr');
  });
});

describe('formatMobileDateTime', () => {
  it('uses locale-aware date tags', () => {
    expect(mobileLocaleTag('tr')).toBe('tr-TR');
    expect(mobileLocaleTag('en')).toBe('en-US');
    expect(formatMobileDateTime('2026-12-28T10:00:00.000Z', 'en')).toContain('2026');
  });

  it('returns an empty string for invalid dates', () => {
    expect(formatMobileDateTime('not-a-date', 'tr')).toBe('');
  });
});
