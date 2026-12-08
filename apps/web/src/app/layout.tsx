import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { getMessages, isLocale } from '@mindloom/shared';
import './globals.css';

export const metadata: Metadata = {
  title: 'MindLoom — ZihinOS',
  description: 'Zero-friction idea capture and evolution workspace.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get('mindloom_locale')?.value;
  const locale = isLocale(rawLocale) ? rawLocale : 'tr';
  const _messages = getMessages(locale);

  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}
