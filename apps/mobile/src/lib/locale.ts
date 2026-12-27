import type { Locale } from '@mindloom/shared';

export function resolveMobileLocale(
  preferred: string | null | undefined,
  deviceLanguage: string | null | undefined,
): Locale {
  const pref = preferred?.trim().toLowerCase();
  if (pref === 'tr' || pref === 'en') {
    return pref;
  }
  const device = deviceLanguage?.trim().toLowerCase();
  if (device?.startsWith('en')) {
    return 'en';
  }
  if (device?.startsWith('tr')) {
    return 'tr';
  }
  return 'tr';
}

export function mobileLocaleTag(locale: Locale): string {
  return locale === 'tr' ? 'tr-TR' : 'en-US';
}

export function formatMobileDateTime(iso: string, locale: Locale): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  return date.toLocaleString(mobileLocaleTag(locale));
}
