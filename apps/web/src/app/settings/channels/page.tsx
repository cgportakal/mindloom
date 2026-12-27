import Link from 'next/link';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getMessages, isLocale } from '@mindloom/shared';
import { ChannelLinkPanel } from '../../../components/channel-link-panel';
import { createSupabaseServerClient } from '../../../lib/supabase/server';
import { unwrapSupabaseResult } from '../../../lib/supabase/query';
import { unlinkChannel } from './actions';

export const dynamic = 'force-dynamic';

interface IdentityRow {
  id: string;
  channel: string;
  external_user_id: string;
  external_username: string | null;
  is_verified: boolean;
  created_at: string;
}

export default async function ChannelsSettingsPage() {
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
      .from('external_identities')
      .select('id, channel, external_user_id, external_username, is_verified, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true }),
    {
      source: 'web',
      action: 'settings.channels.identities.list',
      route: '/settings/channels',
      routeType: 'page',
    },
  );

  const identities = (data ?? []) as IdentityRow[];
  const botUsername = process.env.TELEGRAM_BOT_USERNAME?.trim() || null;

  return (
    <main className="app-shell wide">
      <header className="topbar">
        <div>
          <div className="brand">{messages.appName}</div>
          <div className="status">{messages.channelsTitle}</div>
        </div>
        <Link className="status" href="/">
          {messages.byokBack}
        </Link>
      </header>

      <section className="workshop">
        <article className="panel workshop-main">
          <div className="panel-heading">
            <h1 className="panel-title">{messages.channelsTitle}</h1>
            <span className="status">{identities.length}</span>
          </div>
          <p className="status">{messages.channelsBody}</p>

          {identities.length === 0 ? (
            <p className="status">{messages.channelsNone}</p>
          ) : (
            <ul className="byok-list">
              {identities.map((identity) => (
                <li className="byok-item" key={identity.id}>
                  <div>
                    <strong>{identity.channel}</strong>{' '}
                    <span className="status">
                      {identity.external_username
                        ? `@${identity.external_username}`
                        : identity.external_user_id}
                    </span>
                    <div className="status">
                      {identity.is_verified
                        ? messages.channelsLinked
                        : messages.channelsPending}
                    </div>
                  </div>
                  <form action={unlinkChannel}>
                    <input type="hidden" name="channel" value={identity.channel} />
                    <button className="serendipity-button" type="submit">
                      {messages.channelsUnlink}
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}

          <ChannelLinkPanel messages={messages} botUsername={botUsername} />
        </article>
      </section>
    </main>
  );
}
