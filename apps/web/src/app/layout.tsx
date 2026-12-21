import type { Metadata, Viewport } from 'next';
import { cookies } from 'next/headers';
import { getMessages, isLocale } from '@mindloom/shared';
import { TtsProvider } from '../components/tts-provider';
import './globals.css';

export const metadata: Metadata = {
  title: 'MindLoom — ZihinOS',
  description: 'Zero-friction idea capture and evolution workspace.',
  applicationName: 'MindLoom',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
      { url: '/icon-512.png', type: 'image/png', sizes: '512x512' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  manifest: '/manifest.webmanifest',
};

export const viewport: Viewport = {
  themeColor: '#0E0F14',
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get('mindloom_locale')?.value;
  const locale = isLocale(rawLocale) ? rawLocale : 'tr';
  const messages = getMessages(locale);

  return (
    <html lang={locale}>
      <body>
        <TtsProvider messages={messages}>{children}</TtsProvider>
      </body>
    </html>
  );
}
