import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { getLocales } from 'expo-localization';
import * as SecureStore from 'expo-secure-store';
import { getMessages, type Locale, type Messages } from '@mindloom/shared';
import { resolveMobileLocale } from '../lib/locale';

const LOCALE_KEY = 'mindloom_locale';

interface LocaleContextValue {
  locale: Locale;
  messages: Messages;
  setLocale: (next: Locale) => void;
}

const LocaleContext = createContext<LocaleContextValue | null>(null);

function deviceLanguage(): string | null {
  try {
    return getLocales()[0]?.languageCode ?? null;
  } catch {
    return null;
  }
}

export function LocaleProvider({
  children,
  initialLocale,
}: {
  children: ReactNode;
  initialLocale?: Locale;
}) {
  const [locale, setLocaleState] = useState<Locale>(() =>
    resolveMobileLocale(initialLocale, deviceLanguage()),
  );

  useEffect(() => {
    if (initialLocale) {
      return;
    }
    let active = true;
    const language = deviceLanguage();
    void SecureStore.getItemAsync(LOCALE_KEY)
      .then((stored) => {
        if (active && stored) {
          setLocaleState(resolveMobileLocale(stored, language));
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [initialLocale]);

  const setLocale = useCallback((next: Locale) => {
    setLocaleState(next);
    void SecureStore.setItemAsync(LOCALE_KEY, next).catch(() => undefined);
  }, []);

  const value = useMemo<LocaleContextValue>(
    () => ({ locale, messages: getMessages(locale), setLocale }),
    [locale, setLocale],
  );

  return <LocaleContext.Provider value={value}>{children}</LocaleContext.Provider>;
}

export function useLocaleSettings(): LocaleContextValue {
  const context = useContext(LocaleContext);
  if (!context) {
    throw new Error('useLocaleSettings must be used within LocaleProvider');
  }
  return context;
}

export function useLocale(): Locale {
  return useLocaleSettings().locale;
}

export function useMessages(): Messages {
  return useLocaleSettings().messages;
}
