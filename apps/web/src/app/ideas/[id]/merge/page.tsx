import Link from 'next/link';
import { cookies } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { getMessages, isLocale } from '@mindloom/shared';
import { LanguageToggle } from '../../../../components/language-toggle';
import { MergeForm } from '../../../../components/merge-form';
import { SignOutButton } from '../../../../components/sign-out-button';
import { VaultLockedView } from '../../../../components/vault-locked-view';
import { isUuid } from '../../../../lib/ideas';
import { mergeThreeWay } from '../../../../lib/merge';
import { isVaultUnlocked } from '../../../../lib/vault-server';
import { createSupabaseServerClient } from '../../../../lib/supabase/server';
import { unwrapSupabaseResult } from '../../../../lib/supabase/query';
import { versionLabel } from '../../../../lib/versioning';

export const dynamic = 'force-dynamic';

interface VersionRow {
  id: string;
  version_number: number;
  title_snapshot: string;
  content_md_snapshot: string;
}

export default async function MergeBranchPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ source?: string }>;
}) {
  const { id } = await params;
  const { source: sourceParam } = await searchParams;

  if (!isUuid(id) || typeof sourceParam !== 'string' || !isUuid(sourceParam)) {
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
    route: `/ideas/${id}/merge`,
    routeType: 'page',
  } as const;

  const accessData = await unwrapSupabaseResult(
    supabase
      .from('mind_nodes')
      .select('id, is_vault')
      .eq('id', id)
      .eq('created_by', user.id)
      .maybeSingle(),
    { ...context, action: 'idea.merge.access' },
  );

  if (!accessData) {
    notFound();
  }

  if ((accessData as { is_vault: boolean }).is_vault && !(await isVaultUnlocked(user.id))) {
    const hasPinData = await unwrapSupabaseResult(supabase.rpc('has_vault_pin'), {
      ...context,
      action: 'idea.merge.vaultPin',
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
    { ...context, action: 'idea.merge.detail' },
  );

  if (!ideaData) {
    notFound();
  }

  const idea = ideaData as { id: string; title: string; active_branch_id: string | null };

  const sourceData = await unwrapSupabaseResult(
    supabase
      .from('node_branches')
      .select(
        'id, node_id, status, display_title, forked_from_version_id, head_version_id',
      )
      .eq('id', sourceParam)
      .eq('node_id', idea.id)
      .maybeSingle(),
    { ...context, action: 'idea.merge.sourceBranch' },
  );

  if (!sourceData) {
    notFound();
  }

  const source = sourceData as {
    id: string;
    node_id: string;
    status: string;
    display_title: string;
    forked_from_version_id: string | null;
    head_version_id: string | null;
  };

  if (!idea.active_branch_id) {
    notFound();
  }

  const targetBranchData = await unwrapSupabaseResult(
    supabase
      .from('node_branches')
      .select('head_version_id')
      .eq('id', idea.active_branch_id)
      .maybeSingle(),
    { ...context, action: 'idea.merge.targetBranch' },
  );

  const targetHeadId = (targetBranchData?.head_version_id as string | null) ?? null;

  if (!targetHeadId || !source.forked_from_version_id || !source.head_version_id) {
    notFound();
  }

  const versionData = await unwrapSupabaseResult(
    supabase
      .from('node_versions')
      .select('id, version_number, title_snapshot, content_md_snapshot')
      .in('id', [source.forked_from_version_id, source.head_version_id, targetHeadId]),
    { ...context, action: 'idea.merge.versions' },
  );

  const versions = new Map(
    ((versionData ?? []) as VersionRow[]).map((version) => [version.id, version]),
  );

  const base = versions.get(source.forked_from_version_id);
  const theirs = versions.get(source.head_version_id);
  const ours = versions.get(targetHeadId);

  if (!base || !theirs || !ours) {
    notFound();
  }

  const merge = mergeThreeWay(
    base.content_md_snapshot,
    ours.content_md_snapshot,
    theirs.content_md_snapshot,
  );

  const blockedCode =
    source.status !== 'active'
      ? 'SOURCE_NOT_ACTIVE'
      : source.id === idea.active_branch_id
        ? 'SAME_BRANCH'
        : null;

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
          <h1 className="panel-title">{messages.mergeTitle}</h1>
          <Link className="status" href={`/ideas/${idea.id}`}>
            {messages.mergeBack}
          </Link>
        </div>

        <p className="status">{messages.mergeIntro}</p>

        <dl className="merge-summary">
          <div>
            <dt>{messages.mergeOurBranch}</dt>
            <dd>{versionLabel(ours.version_number)}</dd>
          </div>
          <div>
            <dt>{messages.mergeTheirBranch}</dt>
            <dd>
              {source.display_title} · {versionLabel(theirs.version_number)}
            </dd>
          </div>
          <div>
            <dt>{messages.mergeBaseLabel}</dt>
            <dd>{versionLabel(base.version_number)}</dd>
          </div>
          <div>
            <dt>{messages.mergeDate}</dt>
            <dd>{new Date().toLocaleString(dateLocale)}</dd>
          </div>
        </dl>

        {blockedCode ? (
          <p className="status status-error">
            {blockedCode === 'SOURCE_NOT_ACTIVE'
              ? messages.mergeNotActive
              : messages.mergeSameBranch}
          </p>
        ) : (
          <MergeForm
            ideaId={idea.id}
            sourceBranchId={source.id}
            conflicts={merge.conflicts}
            messages={messages}
          />
        )}
      </section>
    </main>
  );
}
