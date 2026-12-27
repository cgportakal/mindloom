import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { getMessages, isLocale } from '@mindloom/shared';
import { LanguageToggle } from '../../../../../components/language-toggle';
import { SignOutButton } from '../../../../../components/sign-out-button';
import { VaultLockedView } from '../../../../../components/vault-locked-view';
import { diffLines } from '../../../../../lib/diff';
import { isUuid } from '../../../../../lib/ideas';
import { isVaultUnlocked } from '../../../../../lib/vault-server';
import { createSupabaseServerClient } from '../../../../../lib/supabase/server';
import { unwrapSupabaseResult } from '../../../../../lib/supabase/query';
import { versionLabel } from '../../../../../lib/versioning';

export const dynamic = 'force-dynamic';

interface VersionRow {
  id: string;
  version_number: number;
  author_kind: string;
  title_snapshot: string;
  content_md_snapshot: string;
  created_at: string;
}

export default async function VersionComparePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string; versionId: string }>;
  searchParams: Promise<{ against?: string }>;
}) {
  const { id, versionId } = await params;
  const { against } = await searchParams;

  if (!isUuid(id) || !isUuid(versionId)) {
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
    route: `/ideas/${id}/versions/${versionId}`,
    routeType: 'page',
  } as const;

  const accessData = await unwrapSupabaseResult(
    supabase
      .from('mind_nodes')
      .select('id, is_vault')
      .eq('id', id)
      .eq('created_by', user.id)
      .maybeSingle(),
    { ...context, action: 'idea.version.access' },
  );

  if (!accessData) {
    notFound();
  }

  if ((accessData as { is_vault: boolean }).is_vault && !(await isVaultUnlocked(user.id))) {
    const hasPinData = await unwrapSupabaseResult(supabase.rpc('has_vault_pin'), {
      ...context,
      action: 'idea.version.vaultPin',
    });
    return (
      <VaultLockedView
        locale={locale}
        messages={messages}
        hasPin={hasPinData === true}
        backHref={`/ideas/${id}`}
      />
    );
  }

  const ideaData = await unwrapSupabaseResult(
    supabase
      .from('mind_nodes')
      .select('id, title, active_branch_id')
      .eq('id', id)
      .eq('created_by', user.id)
      .maybeSingle(),
    { ...context, action: 'idea.version.detail' },
  );

  if (!ideaData) {
    notFound();
  }

  const idea = ideaData as { id: string; title: string; active_branch_id: string | null };

  const [targetData, versionsData] = await Promise.all([
    unwrapSupabaseResult(
      supabase
        .from('node_versions')
        .select(
          'id, version_number, author_kind, title_snapshot, content_md_snapshot, created_at',
        )
        .eq('id', versionId)
        .eq('node_id', idea.id)
        .maybeSingle(),
      { ...context, action: 'idea.version.target' },
    ),
    unwrapSupabaseResult(
      supabase
        .from('node_versions')
        .select('id, version_number, author_kind, created_at')
        .eq('node_id', idea.id)
        .order('created_at', { ascending: false })
        .limit(100),
      { ...context, action: 'idea.version.list' },
    ),
  ]);

  if (!targetData) {
    notFound();
  }

  const target = targetData as VersionRow;
  const versions = (versionsData ?? []) as Array<
    Pick<VersionRow, 'id' | 'version_number' | 'author_kind' | 'created_at'>
  >;

  let headVersionId: string | null = null;

  if (idea.active_branch_id) {
    const branchData = await unwrapSupabaseResult(
      supabase
        .from('node_branches')
        .select('head_version_id')
        .eq('id', idea.active_branch_id)
        .maybeSingle(),
      { ...context, action: 'idea.version.branch' },
    );

    headVersionId = (branchData?.head_version_id as string | null) ?? null;
  }

  const requestedAgainst =
    typeof against === 'string' && isUuid(against) && against !== target.id ? against : null;
  const againstId = requestedAgainst ?? headVersionId;

  let base = target;

  if (againstId && againstId !== target.id) {
    const baseData = await unwrapSupabaseResult(
      supabase
        .from('node_versions')
        .select(
          'id, version_number, author_kind, title_snapshot, content_md_snapshot, created_at',
        )
        .eq('id', againstId)
        .eq('node_id', idea.id)
        .maybeSingle(),
      { ...context, action: 'idea.version.base' },
    );

    if (baseData) {
      base = baseData as VersionRow;
    }
  }

  const rows = diffLines(base.content_md_snapshot, target.content_md_snapshot);
  const titleChanged = base.title_snapshot.trim() !== target.title_snapshot.trim();
  const hasChanges = titleChanged || rows.some((row) => row.type !== 'same');

  return (
    <main className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/">
          {messages.appName}
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <LanguageToggle locale={locale} messages={messages} />
          <SignOutButton messages={messages} />
        </div>
      </header>

      <section className="panel">
        <div className="panel-heading">
          <h1 className="panel-title">{messages.diffTitle}</h1>
          <Link className="status" href={`/ideas/${idea.id}`}>
            {messages.diffBack}
          </Link>
        </div>

        <p className="status">
          {versionLabel(base.version_number)} → {versionLabel(target.version_number)} ·{' '}
          {new Date(target.created_at).toLocaleString(dateLocale)}
        </p>

        <div className="diff-picker">
          <span className="status">{messages.diffPick}</span>
          <div className="diff-picker-links">
            {versions
              .filter((version) => version.id !== target.id)
              .map((version) => (
                <Link
                  className={`diff-pick ${version.id === base.id ? 'diff-pick-active' : ''}`}
                  key={version.id}
                  href={`/ideas/${idea.id}/versions/${target.id}?against=${version.id}`}
                >
                  {versionLabel(version.version_number)}
                </Link>
              ))}
          </div>
        </div>

        {!hasChanges ? (
          <p className="status">{messages.diffNoChanges}</p>
        ) : (
          <>
            {titleChanged ? (
              <div className="diff-title-change">
                <span className="status">{messages.diffTitleLabel}</span>
                <div className="diff-row diff-removed">
                  <span className="diff-sign">−</span>
                  <span>{base.title_snapshot}</span>
                </div>
                <div className="diff-row diff-added">
                  <span className="diff-sign">+</span>
                  <span>{target.title_snapshot}</span>
                </div>
              </div>
            ) : null}

            <div className="diff-list">
              {rows.map((row, index) => (
                <div className={`diff-row diff-${row.type}`} key={`${row.type}-${index}`}>
                  <span className="diff-sign">
                    {row.type === 'added' ? '+' : row.type === 'removed' ? '−' : ' '}
                  </span>
                  <span>{row.text || ' '}</span>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
