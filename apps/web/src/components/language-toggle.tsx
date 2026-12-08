'use client';

import type { Locale, Messages } from '@mindloom/shared';

export function LanguageToggle({
  locale,
  messages,
}: {
  locale: Locale;
  messages: Messages;
}) {
  function setLocale(next: Locale) {
    document.cookie = `mindloom_locale=${next}; path=/; max-age=31536000; SameSite=Lax`;
    window.location.reload();
  }

  return (
    <div className="status" aria-label={messages.language}>
      <button
        className="button button-secondary"
        type="button"
        onClick={() => setLocale('tr')}
        disabled={locale === 'tr'}
      >
        TR
      </button>
      <span> </span>
      <button
        className="button button-secondary"
        type="button"
        onClick={() => setLocale('en')}
        disabled={locale === 'en'}
      >
        EN
      </button>
    </div>
  );
}
