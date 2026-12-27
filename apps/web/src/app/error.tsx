'use client';

import Link from 'next/link';
import { getMessages } from '@mindloom/shared';
import { useClientLocale } from '../lib/client-locale';

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const locale = useClientLocale();
  const messages = getMessages(locale);

  return (
    <main className="app-shell hero" role="alert">
      <div className="card">
        <h1 className="title" style={{ fontSize: 'clamp(2rem, 6vw, 3rem)' }}>
          {messages.errorTitle}
        </h1>
        <p className="subtitle">{messages.errorBody}</p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <button className="button" type="button" onClick={() => reset()}>
            {messages.errorRetry}
          </button>
          <Link
            className="button button-secondary"
            href="/"
            style={{ display: 'inline-block', textDecoration: 'none' }}
          >
            {messages.backToWorkshop}
          </Link>
        </div>
      </div>
    </main>
  );
}
