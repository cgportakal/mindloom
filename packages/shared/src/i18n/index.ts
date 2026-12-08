import en from './messages/en.json';
import tr from './messages/tr.json';

export type Locale = 'tr' | 'en';

export type Messages = typeof tr;

const dictionaries: Record<Locale, Messages> = {
  tr,
  en,
};

export function getMessages(locale: Locale): Messages {
  return dictionaries[locale] ?? dictionaries.tr;
}

export function isLocale(value: string | undefined): value is Locale {
  return value === 'tr' || value === 'en';
}
