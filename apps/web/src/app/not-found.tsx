import Link from 'next/link';
import { cookies } from 'next/headers';
import { getMessages, isLocale } from '@mindloom/shared';

export default async function NotFound() {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get('mindloom_locale')?.value;
  const locale = isLocale(rawLocale) ? rawLocale : 'tr';
  const messages = getMessages(locale);

  return (
    <main className="app-shell hero">
      <div className="card">
        <h1 className="title" style={{ fontSize: 'clamp(2rem, 6vw, 3rem)' }}>
          {messages.notFoundTitle}
        </h1>
        <p className="subtitle">{messages.notFoundBody}</p>
        <Link className="button" href="/" style={{ display: 'inline-block', textDecoration: 'none' }}>
          {messages.backToWorkshop}
        </Link>
      </div>
    </main>
  );
}
