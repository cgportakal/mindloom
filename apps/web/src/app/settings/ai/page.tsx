import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getMessages, isLocale } from '@mindloom/shared';
import { AiCredentialForm, DeleteAiCredentialForm } from '../../../components/ai-credential-form';
import { createSupabaseServerClient } from '../../../lib/supabase/server';
import { unwrapSupabaseResult } from '../../../lib/supabase/query';

export const dynamic = 'force-dynamic';

interface CredentialRow {
  provider: string;
  key_label: string;
  masked_hint: string;
  model: string | null;
  is_active: boolean;
  updated_at: string;
}

export default async function AiSettingsPage() {
  const cookieStore = await cookies();
  const rawLocale = cookieStore.get('mindloom_locale')?.value;
  const locale = isLocale(rawLocale) ? rawLocale : 'tr';
  const messages = getMessages(locale);

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const data = await unwrapSupabaseResult(
    supabase
      .from('user_ai_credentials')
      .select('provider, key_label, masked_hint, model, is_active, updated_at')
      .eq('created_by', user.id)
      .order('provider', { ascending: true }),
    {
      source: 'web',
      action: 'settings.ai.credentials.list',
      route: '/settings/ai',
      routeType: 'page',
    },
  );

  const workspaceRow = await unwrapSupabaseResult(
    supabase
      .from('workspaces')
      .select('id')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: true })
      .limit(1)
      .maybeSingle(),
    {
      source: 'web',
      action: 'settings.ai.workspace',
      route: '/settings/ai',
      routeType: 'page',
    },
  );

  const credentials = (data ?? []) as CredentialRow[];
  const workspaceId = (workspaceRow as { id: string } | null)?.id ?? '';

  return (
    <main className="app-shell wide">
      <header className="topbar">
        <div>
          <div className="brand">{messages.appName}</div>
          <div className="status">{messages.byokTitle}</div>
        </div>
        <Link className="status" href="/">
          {messages.byokBack}
        </Link>
      </header>

      <section className="workshop">
        <article className="panel workshop-main">
          <div className="panel-heading">
            <h1 className="panel-title">{messages.byokTitle}</h1>
            <span className="status">{credentials.length}</span>
          </div>
          <p className="status">{messages.byokBody}</p>

          {credentials.length === 0 ? (
            <p className="status">{messages.byokEmpty}</p>
          ) : (
            <ul className="byok-list">
              {credentials.map((credential) => (
                <li className="byok-item" key={credential.provider}>
                  <div>
                    <strong>{credential.provider}</strong>{' '}
                    <span className="status">{credential.masked_hint}</span>
                    {credential.model ? (
                      <span className="status"> · {credential.model}</span>
                    ) : null}
                    <div className="status">
                      {credential.key_label} ·{' '}
                      {new Date(credential.updated_at).toLocaleString(
                        locale === 'tr' ? 'tr-TR' : 'en-US',
                      )}
                      {credential.is_active ? '' : ' · pasif'}
                    </div>
                  </div>
                  <DeleteAiCredentialForm
                    provider={credential.provider}
                    workspaceId={workspaceId}
                    deleteLabel={messages.byokDelete}
                    messages={messages}
                  />
                </li>
              ))}
            </ul>
          )}

          <AiCredentialForm messages={messages} workspaceId={workspaceId} />

          <p className="status">{messages.byokSecurityNote}</p>
        </article>
      </section>
    </main>
  );
}
