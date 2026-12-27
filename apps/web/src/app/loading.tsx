import { cookies } from 'next/headers';
import { getMessages, isLocale } from '@mindloom/shared';

export default async function Loading() {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get('mindloom_locale')?.value;
  const locale = isLocale(rawLocale) ? rawLocale : 'tr';
  const messages = getMessages(locale);

  return (
    <main className="app-shell wide" aria-busy="true" aria-live="polite">
      <span className="sr-only">{messages.loadingLabel}</span>
      <div className="topbar" aria-hidden="true">
        <div className="skeleton skeleton-pill" style={{ width: 148 }} />
        <div style={{ display: 'flex', gap: 8 }}>
          <div className="skeleton skeleton-pill" style={{ width: 96 }} />
          <div className="skeleton skeleton-pill" style={{ width: 84 }} />
        </div>
      </div>
      <div className="skeleton skeleton-panel" style={{ height: 128, marginBottom: 24 }} aria-hidden="true" />
      <div className="workshop" aria-hidden="true">
        <div className="panel">
          <div className="skeleton skeleton-line" style={{ width: '38%', height: 20, marginBottom: 18 }} />
          <div className="skeleton skeleton-panel" style={{ height: 160, marginBottom: 12 }} />
          <div className="skeleton skeleton-line" style={{ width: '72%' }} />
        </div>
        <div className="panel">
          <div className="skeleton skeleton-line" style={{ width: '46%', height: 20, marginBottom: 18 }} />
          <div className="skeleton-grid">
            <div className="skeleton skeleton-line" style={{ width: '82%' }} />
            <div className="skeleton skeleton-line" style={{ width: '94%' }} />
            <div className="skeleton skeleton-line" style={{ width: '68%' }} />
            <div className="skeleton skeleton-line" style={{ width: '88%' }} />
          </div>
        </div>
      </div>
    </main>
  );
}
