import { cookies } from 'next/headers';
import { getMessages, isLocale } from '@mindloom/shared';

export async function getLoadingMessages() {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get('mindloom_locale')?.value;
  const locale = isLocale(rawLocale) ? rawLocale : 'tr';
  return getMessages(locale);
}
