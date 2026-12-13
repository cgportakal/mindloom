import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getMessages, isLocale } from '@mindloom/shared';
import { deleteAiCredential, saveAiCredential } from './actions';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

export const dynamic = 'force-dynamic';

interface CredentialRow {
  provider: string;
  key_label: string;
  masked_hint: string;
  model: string | null;
  is_active: boolean;
  updated_at: string;
}

const PROVIDERS = ['gemini', 'openai', 'openrouter'] as const;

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

  const { data } = await supabase
    .from('user_ai_credentials')
    .select('provider, key_label, masked_hint, model, is_active, updated_at')
    .eq('created_by', user.id)
    .order('provider', { ascending: true });

  const credentials = (data ?? []) as CredentialRow[];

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
                  <form action={deleteAiCredential}>
                    <input type="hidden" name="provider" value={credential.provider} />
                    <button className="serendipity-button" type="submit">
                      {messages.byokDelete}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}

          <form action={saveAiCredential} className="byok-form">
            <label className="byok-field">
              <span className="status">{messages.byokProvider}</span>
              <select name="provider" defaultValue="gemini">
                {PROVIDERS.map((provider) => (
                  <option key={provider} value={provider}>
                    {provider}
                  </option>
                ))}
              </select>
            </label>

            <label className="byok-field">
              <span className="status">{messages.byokKey}</span>
              <input
                name="apiKey"
                type="password"
                autoComplete="off"
                required
                placeholder="sk-..."
              />
            </label>

            <label className="byok-field">
              <span className="status">{messages.byokModel}</span>
              <input name="model" type="text" placeholder="gemini-3.5-flash-lite" />
            </label>

            <label className="byok-field">
              <span className="status">{messages.byokLabel}</span>
              <input name="label" type="text" placeholder={messages.byokLabelPlaceholder} />
            </label>

            <button className="serendipity-button primary" type="submit">
              {messages.byokSave}
            </button>
          </form>

          <p className="status">{messages.byokSecurityNote}</p>
        </article>
      </section>
    </main>
  );
}
