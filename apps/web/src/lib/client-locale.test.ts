import { describe, expect, it } from 'vitest';
import { resolveClientLocale } from './client-locale';

describe('resolveClientLocale', () => {
  it('prefers a valid document language', () => {
    expect(resolveClientLocale('en', 'mindloom_locale=tr')).toBe('en');
    expect(resolveClientLocale('tr', 'mindloom_locale=en')).toBe('tr');
  });

  it('falls back to the locale cookie when html lang is missing or invalid', () => {
    expect(resolveClientLocale(undefined, 'foo=bar; mindloom_locale=en; baz=1')).toBe('en');
    expect(resolveClientLocale('de', 'mindloom_locale=tr')).toBe('tr');
    expect(resolveClientLocale('', 'mindloom_locale=en')).toBe('en');
  });

  it('defaults to Turkish when neither source is valid', () => {
    expect(resolveClientLocale(null, null)).toBe('tr');
    expect(resolveClientLocale('de', 'mindloom_locale=de')).toBe('tr');
    expect(resolveClientLocale('TR', 'mindloom_locale=TR')).toBe('tr');
    expect(resolveClientLocale('en', 'mindloom_locale=%E0%A4%A')).toBe('en');
  });
});
