import Link from 'next/link';
import type { Messages } from '@mindloom/shared';
import { LanguageToggle } from './language-toggle';
import { SignOutButton } from './sign-out-button';
import { VaultUnlockForm } from './vault-unlock-form';

export function VaultLockedView({
  locale,
  messages,
  hasPin,
  next,
  backHref = '/',
  backLabel,
}: {
  locale: 'tr' | 'en';
  messages: Messages;
  hasPin: boolean;
  next?: string | null;
  backHref?: string;
  backLabel?: string;
}) {
  return (
    <main className="app-shell wide">
      <header className="topbar">
        <Link className="brand" href="/">
          {messages.appName}
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Link className="status" href="/media">
            {messages.mediaTitle}
          </Link>
          <Link className="status" href="/reader">
            {messages.readerTitle}
          </Link>
          <Link className="status" href="/vault">
            {messages.vaultTitle}
          </Link>
          <LanguageToggle locale={locale} messages={messages} />
          <SignOutButton messages={messages} />
        </div>
      </header>

      <section className="vault-shell">
        <article className="panel vault-panel vault-locked-panel">
          <Link className="status" href={backHref}>
            {backLabel ?? messages.detailBack}
          </Link>
          <h1 className="panel-title">{messages.vaultLockedTitle}</h1>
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
        </article>
      </section>
    </main>
  );
}
