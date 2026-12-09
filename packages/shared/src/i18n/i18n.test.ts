import { describe, expect, it } from 'vitest';
import { getMessages, isLocale } from './index';
import en from './messages/en.json';
import tr from './messages/tr.json';

describe('i18n dictionaries', () => {
  it('keeps Turkish and English keys in sync', () => {
    expect(Object.keys(en).sort()).toEqual(Object.keys(tr).sort());
  });

  it('has no empty translations', () => {
    for (const [locale, dictionary] of [
      ['tr', tr],
      ['en', en],
    ] as const) {
      for (const [key, value] of Object.entries(dictionary)) {
        expect(value.trim(), `${locale}.${key}`).not.toBe('');
      }
    }
  });

  it('returns the requested dictionary', () => {
    expect(getMessages('tr')).toBe(tr);
    expect(getMessages('en')).toBe(en);
  });

  it('exposes the app name in both languages', () => {
    expect(getMessages('tr').appName.length).toBeGreaterThan(0);
    expect(getMessages('en').appName.length).toBeGreaterThan(0);
  });
});

describe('isLocale', () => {
  it('accepts supported locales', () => {
    expect(isLocale('tr')).toBe(true);
    expect(isLocale('en')).toBe(true);
  });

  it('rejects everything else', () => {
    expect(isLocale('de')).toBe(false);
    expect(isLocale('TR')).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
