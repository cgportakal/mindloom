export type FormatLocale = 'tr' | 'en';

/** Formats a money amount for the active UI locale; falls back safely on invalid currency codes. */
export function formatMoney(amount: number, currency: string, locale: FormatLocale): string {
  try {
    return new Intl.NumberFormat(locale === 'tr' ? 'tr-TR' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${Math.round(amount)} ${currency}`;
  }
}
