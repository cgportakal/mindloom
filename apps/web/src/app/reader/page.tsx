import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getMessages, isLocale } from '@mindloom/shared';
import { ArticleLinkForm } from '../../components/article-link-form';
import { LanguageToggle } from '../../components/language-toggle';
import { SignOutButton } from '../../components/sign-out-button';
import { createSupabaseServerClient } from '../../lib/supabase/server';
import { unwrapSupabaseResult } from '../../lib/supabase/query';

export const dynamic = 'force-dynamic';

interface ArticleRow {
  node_id: string;
  source_url: string | null;
  estimated_duration_minutes: number | null;
  progress_percent: number;
  consumption_status: string;
  created_at: string;
  mind_nodes: { title: string; is_vault?: boolean } | { title: string; is_vault?: boolean }[] | null;
}

function relationTitle(relation: ArticleRow['mind_nodes']): string {
  const node = Array.isArray(relation) ? relation[0] : relation;
  return node?.title?.trim() ?? '';
}

function relationIsVault(relation: ArticleRow['mind_nodes']): boolean {
  const node = Array.isArray(relation) ? relation[0] : relation;
  return node?.is_vault === true;
}

function sourceHost(sourceUrl: string | null): string {
  if (!sourceUrl) {
    return '';
  }

  try {
    return new URL(sourceUrl).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

export default async function ReaderListPage() {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get('mindloom_locale')?.value;
  const locale = isLocale(rawLocale) ? rawLocale : 'tr';
  const messages = getMessages(locale);
  const dateLocale = locale === 'tr' ? 'tr-TR' : 'en-US';

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const data = await unwrapSupabaseResult(
    supabase
      .from('media_items')
      .select(
        'node_id, source_url, estimated_duration_minutes, progress_percent, consumption_status, created_at, mind_nodes!media_items_node_id_fkey(title, is_vault)',
      )
      .eq('media_subtype', 'article')
      .order('created_at', { ascending: false })
      .limit(50),
    {
      source: 'web',
      action: 'reader.articles.list',
      route: '/reader',
      routeType: 'page',
    },
  );

  const articles = ((data ?? []) as ArticleRow[]).filter(
    (article) => !relationIsVault(article.mind_nodes),
  );

  return (
    <main className="app-shell wide">
      <header className="topbar">
        <div>
          <Link className="brand" href="/">
            {messages.appName}
          </Link>
          <div className="status">{user.email}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link className="status" href="/">
            {messages.readerIdeasLink}
          </Link>
          <Link className="status" href="/media">
            {messages.mediaTitle}
          </Link>
          <LanguageToggle locale={locale} messages={messages} />
          <SignOutButton messages={messages} />
        </div>
      </header>

      <section className="panel reader-room">
        <div className="panel-heading">
          <h1 className="panel-title">{messages.readerTitle}</h1>
          <span className="status">
            {articles.length} {messages.readerCountLabel}
          </span>
        </div>

        <ArticleLinkForm messages={messages} />

        {articles.length === 0 ? <p className="status">{messages.readerEmpty}</p> : null}

        {articles.length > 0 ? (
          <ul className="reader-list">
            {articles.map((article) => {
              const title = relationTitle(article.mind_nodes) || messages.untitledIdea;
              const host = sourceHost(article.source_url);
              const progress = Math.round(article.progress_percent);
              const completed = article.consumption_status === 'completed';

              return (
                <li className="reader-card" key={article.node_id}>
                  <div className="reader-card-heading">
                    <Link className="media-title" href={`/reader/${article.node_id}`}>
                      {title}
                    </Link>
                    <span className="status">
                      {[
                        host,
                        article.estimated_duration_minutes
                          ? `${article.estimated_duration_minutes} ${messages.readerMinutesSuffix}`
                          : null,
                        new Date(article.created_at).toLocaleDateString(dateLocale),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </div>

                  <div className="reader-card-progress">
                    <div className="article-progress">
                      <div
                        className="article-progress-bar"
                        style={{ width: `${completed ? 100 : progress}%` }}
                      />
                    </div>
                    <span className="status">
                      {completed
                        ? messages.readerCompleted
                        : `${messages.readerProgress}: ${progress}%`}
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        ) : null}
      </section>
    </main>
  );
}
