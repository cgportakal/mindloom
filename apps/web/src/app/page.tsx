import { cookies } from 'next/headers';
import { getMessages, isLocale } from '@mindloom/shared';
import type { MindNodeSummary } from '@mindloom/db';
import { CapturePanel } from '../components/capture-panel';
import { LanguageToggle } from '../components/language-toggle';
import { LoginForm } from '../components/login-form';
import { SignOutButton } from '../components/sign-out-button';
import { createSupabaseServerClient } from '../lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get('mindloom_locale')?.value;
  const locale = isLocale(rawLocale) ? rawLocale : 'tr';
  const messages = getMessages(locale);
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <main className="app-shell hero">
        <LoginForm messages={messages} />
        <div style={{ marginTop: 24 }}>
          <LanguageToggle locale={locale} messages={messages} />
        </div>
      </main>
    );
  }

  const { data } = await supabase
    .from('mind_nodes')
    .select('id, title, current_content_md, stage, created_at')
    .eq('created_by', user.id)
    .order('created_at', { ascending: false })
    .limit(20);

  const ideas: MindNodeSummary[] = data ?? [];

  return (
    <main className="app-shell">
      <header className="topbar">
        <div>
          <div className="brand">{messages.appName}</div>
          <div className="status">{user.email}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <LanguageToggle locale={locale} messages={messages} />
          <SignOutButton messages={messages} />
        </div>
      </header>

      <CapturePanel locale={locale} messages={messages} />

      <section>
        <h2>{messages.recentIdeas}</h2>
        {ideas.length === 0 ? (
          <p className="status">{messages.emptyInbox}</p>
        ) : (
          <div className="idea-list">
            {ideas.map((idea) => (
              <article className="idea-item" key={idea.id}>
                <div>{idea.title || idea.current_content_md}</div>
                <div className="idea-meta">
                  <span>{idea.stage}</span>
                  <time dateTime={idea.created_at}>
                    {new Date(idea.created_at).toLocaleString(locale === 'tr' ? 'tr-TR' : 'en-US')}
                  </time>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
