import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getMessages, isLocale } from '@mindloom/shared';
import { LanguageToggle } from '../../components/language-toggle';
import { SignOutButton } from '../../components/sign-out-button';
import { VaultLockButton } from '../../components/vault-lock-button';
import { VaultUnlockForm } from '../../components/vault-unlock-form';
import { firstParam, getIdeaTitle, stageLabel } from '../../lib/ideas';
import { sanitizeVaultNextPath } from '../../lib/vault-shared';
import { isVaultUnlocked } from '../../lib/vault-server';
import { createSupabaseServerClient } from '../../lib/supabase/server';
import { unwrapSupabaseResult } from '../../lib/supabase/query';

export const dynamic = 'force-dynamic';

interface VaultIdeaRow {
  id: string;
  title: string;
  current_content_md: string;
  stage: string;
  updated_at: string;
}

export default async function VaultPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const next = sanitizeVaultNextPath(firstParam(params.next));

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

  const vaultContext = {
    source: 'web',
    route: '/vault',
    routeType: 'page',
  } as const;
  const unlocked = await isVaultUnlocked(user.id);
  const hasPinData = await unwrapSupabaseResult(supabase.rpc('has_vault_pin'), {
    ...vaultContext,
    action: 'vault.pin.status',
  });
  const hasPin = hasPinData === true;

  let vaultIdeas: VaultIdeaRow[] = [];
  if (unlocked) {
    const data = await unwrapSupabaseResult(
      supabase
        .from('mind_nodes')
        .select('id, title, current_content_md, stage, updated_at')
        .eq('created_by', user.id)
        .eq('is_vault', true)
        .order('updated_at', { ascending: false })
        .limit(100),
      { ...vaultContext, action: 'vault.ideas.list' },
    );
    vaultIdeas = (data ?? []) as VaultIdeaRow[];
  }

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
            {messages.vaultBackHome}
          </Link>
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

      <section className="vault-shell">
        <article className="panel vault-panel">
          <div className="panel-heading">
            <h1 className="panel-title">{messages.vaultTitle}</h1>
            <span className="status">
              {unlocked ? vaultIdeas.length : messages.vaultLockedTitle}
            </span>
          </div>

          {unlocked ? (
            <div className="vault-content">
              <div className="vault-toolbar">
                <p className="status">{messages.vaultUnlockedNote}</p>
                <VaultLockButton messages={messages} />
              </div>

              <h2 className="panel-title">{messages.vaultListTitle}</h2>
              {vaultIdeas.length === 0 ? (
                <p className="status">{messages.vaultEmpty}</p>
              ) : (
                <ul className="vault-list">
                  {vaultIdeas.map((idea) => {
                    const title = getIdeaTitle(idea.title, idea.current_content_md);
                    const stage = stageLabel(idea.stage, messages);
                    return (
                      <li className="vault-item" key={idea.id}>
                        <Link className="vault-item-link" href={`/ideas/${idea.id}`}>
                          {title || messages.untitledIdea}
                        </Link>
                        <span className="status">
                          {stage ?? idea.stage} ·{' '}
                          {new Date(idea.updated_at).toLocaleString(dateLocale)}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ) : (
            <div className="vault-locked-panel">
              <h2 className="panel-title">
                {hasPin ? messages.vaultLockedTitle : messages.vaultTitle}
              </h2>
              <p className="status">
                {hasPin ? messages.vaultUnlockDescription : messages.vaultSetupDescription}
              </p>
              {next === '/api/export' ? (
                <p className="status">{messages.vaultExportUnlockHint}</p>
              ) : null}
              <VaultUnlockForm
                mode={hasPin ? 'unlock' : 'setup'}
                messages={messages}
                next={next}
              />
            </div>
          )}
        </article>
      </section>
    </main>
  );
}
