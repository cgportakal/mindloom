import { cookies } from 'next/headers';
import Link from 'next/link';
import type { MindNodeSummary } from '@mindloom/db';
import { getMessages, isLocale } from '@mindloom/shared';
import { CapturePanel } from '../components/capture-panel';
import { IdeaFilters } from '../components/idea-filters';
import { IdeaList } from '../components/idea-list';
import { LanguageToggle } from '../components/language-toggle';
import { LoginForm } from '../components/login-form';
import { SignOutButton } from '../components/sign-out-button';
import {
  buildIdeaSearchQuery,
  firstParam,
  parseStageFilter,
} from '../lib/ideas';
import { createSupabaseServerClient } from '../lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string | string[]; stage?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawQuery = firstParam(params.q) ?? '';
  const query = buildIdeaSearchQuery(rawQuery);
  const stage = parseStageFilter(firstParam(params.stage));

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

  let request = supabase
    .from('mind_nodes')
    .select('id, title, current_content_md, stage, created_at')
    .eq('created_by', user.id)
    .order('created_at', { ascending: false })
    .limit(50);

  if (stage) {
    request = request.eq('stage', stage);
  }

  if (query) {
    request = request.textSearch('search_vector', query, {
      type: 'websearch',
      config: 'simple',
    });
  }

  const { data } = await request;
  const ideas = (data ?? []) as MindNodeSummary[];

  return (
    <main className="app-shell wide">
      <header className="topbar">
        <div>
          <div className="brand">{messages.appName}</div>
          <div className="status">{user.email}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link className="status" href="/media">
            {messages.mediaTitle}
          </Link>
          <Link className="status" href="/reader">
            {messages.readerTitle}
          </Link>
          <LanguageToggle locale={locale} messages={messages} />
          <SignOutButton messages={messages} />
        </div>
      </header>

      <CapturePanel locale={locale} messages={messages} />

      <section className="workshop">
        <aside className="panel workshop-sidebar">
          <div className="panel-heading">
            <h1 className="panel-title">{messages.workshopTitle}</h1>
            <span className="status">
              {ideas.length} {messages.ideasFound}
            </span>
          </div>

          <IdeaFilters messages={messages} query={query} stage={stage} />

          <IdeaList
            ideas={ideas}
            messages={messages}
            locale={locale}
            emptyMessage={query || stage ? messages.noSearchResults : messages.emptyInbox}
          />
        </aside>

        <section className="panel workshop-main">
          <div className="empty-state">
            <h2>{messages.selectIdea}</h2>
            <p className="status">{messages.selectIdeaHint}</p>
          </div>
        </section>
      </section>
    </main>
  );
}
