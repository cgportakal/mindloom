'use client';

import type { Messages } from '@mindloom/shared';
import { useState } from 'react';
import { lockVaultAction } from '../app/vault/actions';

export function VaultLockButton({
  messages,
  redirectTo = '/vault',
}: {
  messages: Messages;
  redirectTo?: string;
}) {
  const [busy, setBusy] = useState(false);

  async function lock() {
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      await lockVaultAction();
      // Tam sayfa geçişi istemci yönlendirici önbelleğindeki eski Vault
      // içeriğini de temizler.
      window.location.assign(redirectTo);
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      className="status vault-lock-button"
      type="button"
      onClick={() => void lock()}
      disabled={busy}
    >
      {messages.vaultLockButton}
    </button>
  );
}
