'use client';

import { useEffect, useState } from 'react';
import { isLocale, type Locale } from '@mindloom/shared';

export function resolveClientLocale(
  lang: string | null | undefined,
  cookieHeader: string | null | undefined,
): Locale {
  if (isLocale(lang ?? undefined)) {
    return lang as Locale;
  }

  const match = /(?:^|;\s*)mindloom_locale=([^;]+)/.exec(cookieHeader ?? '');
  if (match) {
    let decoded = match[1];
    try {
      decoded = decodeURIComponent(match[1]);
    } catch {
      // Keep the raw cookie value if it is malformed.
    }
    if (isLocale(decoded)) {
      return decoded;
    }
  }

  return 'tr';
}

export function useClientLocale(): Locale {
  const [locale, setLocale] = useState<Locale>('tr');

  useEffect(() => {
    setLocale(resolveClientLocale(document.documentElement.lang, document.cookie));
  }, []);

  return locale;
}
