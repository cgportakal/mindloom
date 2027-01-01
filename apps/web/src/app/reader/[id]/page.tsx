import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { getMessages, isLocale } from '@mindloom/shared';
import type { HighlightTarget } from '../../../components/article-reader';
import { LazyArticleReader } from '../../../components/lazy-article-reader';
import { LanguageToggle } from '../../../components/language-toggle';
import { SignOutButton } from '../../../components/sign-out-button';
import { VaultLockedView } from '../../../components/vault-locked-view';
import { isUuid } from '../../../lib/ideas';
import type { ArticleHighlight } from '../../../lib/highlight';
import { countWords } from '../../../lib/reader';
import { isSafeHttpUrl } from '../../../lib/url-safety';
import { isVaultUnlocked } from '../../../lib/vault-server';
import { createSupabaseServerClient } from '../../../lib/supabase/server';
import { unwrapSupabaseResult } from '../../../lib/supabase/query';

export const dynamic = 'force-dynamic';

interface ArticleDetail {
  node_id: string;
  source_url: string | null;
  reader_clean_markdown: string | null;
  estimated_duration_minutes: number | null;
  progress_percent: number;
  consumption_status: string;
  created_at: string;
  mind_nodes: { title: string; is_vault?: boolean } | { title: string; is_vault?: boolean }[] | null;
}

interface HighlightRow {
  id: string;
  quoted_text: string | null;
  user_annotation: string | null;
  linked_idea_node_id: string | null;
  created_at: string;
  mind_nodes: { title: string; is_vault?: boolean } | { title: string; is_vault?: boolean }[] | null;
}

interface IdeaOption {
  id: string;
  title: string;
}

function relationTitle(relation: ArticleDetail['mind_nodes']): string {
  const node = Array.isArray(relation) ? relation[0] : relation;
  return node?.title?.trim() ?? '';
}

function relationIsVault(
  relation: { title: string; is_vault?: boolean } | { title: string; is_vault?: boolean }[] | null,
): boolean {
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

export default async function ReaderDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ highlight?: string | string[] }>;
}) {
  const { id } = await params;
  const { highlight: highlightParam } = await searchParams;
  const focusHighlightId =
    typeof highlightParam === 'string' ? highlightParam : highlightParam?.[0] ?? null;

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

  const context = {
    source: 'web',
    route: `/reader/${id}`,
    routeType: 'page',
  } as const;
  const data = await unwrapSupabaseResult(
    supabase
      .from('media_items')
      .select(
        'node_id, source_url, reader_clean_markdown, estimated_duration_minutes, progress_percent, consumption_status, created_at, mind_nodes!media_items_node_id_fkey(title, is_vault)',
      )
      .eq('node_id', id)
      .maybeSingle(),
    { ...context, action: 'reader.article.detail' },
  );

  if (!data) {
    notFound();
  }

  const article = data as ArticleDetail;
  if (relationIsVault(article.mind_nodes) && !(await isVaultUnlocked(user.id))) {
    const hasPinData = await unwrapSupabaseResult(supabase.rpc('has_vault_pin'), {
      ...context,
      action: 'reader.article.vaultPin',
    });
    return (
      <VaultLockedView
        locale={locale}
        messages={messages}
        hasPin={hasPinData === true}
        backHref="/reader"
        backLabel={messages.readerBackToList}
      />
    );
  }

  const title = relationTitle(article.mind_nodes) || messages.untitledIdea;
  const markdown = article.reader_clean_markdown ?? '';
  const safeSourceUrl = isSafeHttpUrl(article.source_url) ? article.source_url : null;
  const host = sourceHost(safeSourceUrl);
  const words = countWords(markdown);

  const [highlightData, ideaData] = await Promise.all([
    unwrapSupabaseResult(
      supabase
        .from('media_highlights')
        .select(
          'id, quoted_text, user_annotation, linked_idea_node_id, created_at, mind_nodes!media_highlights_linked_idea_node_id_fkey(title, is_vault)',
        )
        .eq('media_node_id', id)
        .eq('highlight_kind', 'text_quote')
        .order('created_at', { ascending: true }),
      { ...context, action: 'reader.article.highlights' },
    ),
    unwrapSupabaseResult(
      supabase
        .from('mind_nodes')
        .select('id, title')
        .eq('created_by', user.id)
        .eq('is_vault', false)
        .order('created_at', { ascending: false })
        .limit(20),
      { ...context, action: 'reader.article.targets' },
    ),
  ]);

  const highlightRows = ((highlightData ?? []) as HighlightRow[]).filter(
    (row) => !relationIsVault(row.mind_nodes),
  );
  const highlights: ArticleHighlight[] = highlightRows.map((row) => ({
    id: row.id,
    quotedText: row.quoted_text ?? '',
    annotation: row.user_annotation ?? '',
    ideaId: row.linked_idea_node_id,
    ideaTitle: relationTitle(row.mind_nodes),
    createdAt: row.created_at,
  }));
  const targets: HighlightTarget[] = ((ideaData ?? []) as IdeaOption[]).map((idea) => ({
    id: idea.id,
    title: idea.title,
  }));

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

        {safeSourceUrl ? (
          <a
            className="media-download reader-source"
            href={safeSourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {messages.readerSource}: {host}
          </a>
        ) : null}

        {markdown ? (
          <LazyArticleReader
            nodeId={article.node_id}
            title={title}
            locale={locale}
            markdown={markdown}
            initialProgress={article.progress_percent}
            messages={messages}
            targets={targets}
            highlights={highlights}
            focusHighlightId={focusHighlightId}
          />
        ) : (
          <p className="status status-error">{messages.readerUnavailable}</p>
        )}
      </section>
    </main>
  );
}
