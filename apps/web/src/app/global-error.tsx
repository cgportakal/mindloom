'use client';

import { getMessages } from '@mindloom/shared';
import { useClientLocale } from '../lib/client-locale';

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  const locale = useClientLocale();
  const messages = getMessages(locale);

  return (
    <html lang={locale}>
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'grid',
          placeItems: 'center',
          padding: 24,
          background: '#0b1020',
          color: '#e8ecff',
          fontFamily: 'Inter, ui-sans-serif, system-ui, sans-serif',
        }}
      >
        <main
          role="alert"
          style={{
            width: '100%',
            maxWidth: 560,
            textAlign: 'center',
            padding: 32,
            border: '1px solid #273354',
            borderRadius: 20,
            background: '#121a2e',
          }}
        >
          <h1 style={{ fontSize: 'clamp(2rem, 6vw, 3rem)', margin: '0 0 12px' }}>{messages.errorTitle}</h1>
          <p style={{ color: '#aab4d4', fontSize: '1.125rem', margin: '0 0 32px' }}>{messages.errorBody}</p>
          <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                border: 0,
                borderRadius: 12,
                padding: '13px 20px',
                background: '#7c5cff',
                color: 'white',
                cursor: 'pointer',
                fontWeight: 650,
              }}
            >
              {messages.errorRetry}
            </button>
            <a
              href="/"
              style={{
                borderRadius: 12,
                padding: '13px 20px',
                border: '1px solid #273354',
                color: '#e8ecff',
                textDecoration: 'none',
                fontWeight: 650,
              }}
            >
              {messages.backToWorkshop}
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
