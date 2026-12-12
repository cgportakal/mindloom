import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { getMessages, isLocale } from '@mindloom/shared';
import { ArticleReader } from '../../../components/article-reader';
import { LanguageToggle } from '../../../components/language-toggle';
import { SignOutButton } from '../../../components/sign-out-button';
import { isUuid } from '../../../lib/ideas';
import { countWords } from '../../../lib/reader';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

export const dynamic = 'force-dynamic';

interface ArticleDetail {
  node_id: string;
  source_url: string | null;
  reader_clean_markdown: string | null;
  estimated_duration_minutes: number | null;
  progress_percent: number;
  consumption_status: string;
  created_at: string;
  mind_nodes: { title: string } | { title: string }[] | null;
}

function relationTitle(relation: ArticleDetail['mind_nodes']): string {
  const node = Array.isArray(relation) ? relation[0] : relation;
  return node?.title?.trim() ?? '';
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

export default async function ReaderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  if (!isUuid(id)) {
    notFound();
  }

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

  const { data } = await supabase
    .from('media_items')
    .select(
      'node_id, source_url, reader_clean_markdown, estimated_duration_minutes, progress_percent, consumption_status, created_at, mind_nodes!media_items_node_id_fkey(title)',
    )
    .eq('node_id', id)
    .maybeSingle();

  if (!data) {
    notFound();
  }

  const article = data as ArticleDetail;
  const title = relationTitle(article.mind_nodes) || messages.untitledIdea;
  const markdown = article.reader_clean_markdown ?? '';
  const host = sourceHost(article.source_url);
  const words = countWords(markdown);

  return (
    <main className="app-shell reader-shell">
      <header className="topbar">
        <div>
          <Link className="brand" href="/">
            {messages.appName}
          </Link>
          <div className="status">{user.email}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link className="status" href="/reader">
            {messages.readerBackToList}
          </Link>
          <Link className="status" href="/media">
            {messages.mediaTitle}
          </Link>
          <LanguageToggle locale={locale} messages={messages} />
          <SignOutButton messages={messages} />
        </div>
      </header>

      <section className="panel reader-article">
        <div className="panel-heading">
          <h1 className="panel-title">{title}</h1>
          <span className="status">
            {[
              host,
              article.estimated_duration_minutes
                ? `${article.estimated_duration_minutes} ${messages.readerMinutesSuffix}`
                : null,
              `${words} ${messages.readerWordsSuffix}`,
              new Date(article.created_at).toLocaleDateString(dateLocale),
            ]
              .filter(Boolean)
              .join(' · ')}
          </span>
        </div>

        {article.source_url ? (
          <a
            className="media-download reader-source"
            href={article.source_url}
            target="_blank"
            rel="noopener noreferrer"
          >
            {messages.readerSource}: {host}
          </a>
        ) : null}

        {markdown ? (
          <ArticleReader
            nodeId={article.node_id}
            markdown={markdown}
            initialProgress={article.progress_percent}
            messages={messages}
          />
        ) : (
          <p className="status status-error">{messages.readerUnavailable}</p>
        )}
      </section>
    </main>
  );
}
