'use client';

import type { Messages } from '@mindloom/shared';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { setIdeaVaultAction } from '../app/vault/actions';
import type { SetIdeaVaultErrorCode } from '../lib/vault-action-types';

export function VaultControls({
  ideaId,
  isVault,
  messages,
}: {
  ideaId: string;
  isVault: boolean;
  messages: Messages;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<SetIdeaVaultErrorCode | null>(null);

  async function toggleVault() {
    if (busy) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const result = await setIdeaVaultAction({ ideaId, vault: !isVault });
      if (result.status === 'error') {
        setError(result.code);
        return;
      }
      router.refresh();
    } catch {
      setError('FAILED');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="vault-controls">
      <button
        className="button button-secondary"
        type="button"
        onClick={() => void toggleVault()}
        disabled={busy}
      >
        {isVault ? messages.vaultRemoveFromVault : messages.vaultMoveToVault}
      </button>

      {error === 'PIN_REQUIRED' ? (
        <span className="status status-error">
          {messages.vaultPinRequired}{' '}
          <Link className="status" href="/vault">
            {messages.vaultTitle}
          </Link>
        </span>
      ) : null}
      {error === 'VAULT_LOCKED' ? (
        <span className="status status-error">
          {messages.vaultLockedError}{' '}
          <Link className="status" href="/vault">
            {messages.vaultTitle}
          </Link>
        </span>
      ) : null}
      {error && error !== 'PIN_REQUIRED' && error !== 'VAULT_LOCKED' ? (
        <span className="status status-error">{messages.vaultActionFailed}</span>
      ) : null}
    </div>
  );
}
