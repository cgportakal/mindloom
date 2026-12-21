'use client';

import type { Messages } from '@mindloom/shared';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import {
  setupVaultPinAction,
  unlockVaultAction,
} from '../app/vault/actions';
import type { VaultActionErrorCode } from '../lib/vault-action-types';
import { sanitizeVaultNextPath } from '../lib/vault-shared';

export function VaultUnlockForm({
  mode,
  messages,
  next,
}: {
  mode: 'unlock' | 'setup';
  messages: Messages;
  next?: string | null;
}) {
  const router = useRouter();
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function errorForCode(code: VaultActionErrorCode): string {
    switch (code) {
      case 'PIN_FORMAT':
        return messages.vaultPinInvalidFormat;
      case 'PIN_MISMATCH':
        return messages.vaultPinMismatch;
      case 'INVALID_PIN':
        return messages.vaultPinWrong;
      case 'CONFIG_MISSING':
        return messages.vaultConfigMissing;
      default:
        return messages.vaultPinFailed;
    }
  }

  async function submit() {
    if (busy) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const result =
        mode === 'setup'
          ? await setupVaultPinAction({ pin, confirmPin })
          : await unlockVaultAction({ pin });

      if (result.status === 'error') {
        setError(errorForCode(result.code));
        return;
      }

      const safeNext = sanitizeVaultNextPath(next);
      if (safeNext) {
        window.location.assign(safeNext);
        return;
      }

      setPin('');
      setConfirmPin('');
      router.refresh();
    } catch {
      setError(messages.vaultPinFailed);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="vault-form"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <label className="byok-field">
        <span className="status">{messages.vaultPinLabel}</span>
        <input
          name="vaultPin"
          type="password"
          inputMode="numeric"
          pattern="[0-9]{4,6}"
          maxLength={6}
          autoComplete="off"
          required
          value={pin}
          placeholder={messages.vaultPinPlaceholder}
          onChange={(event) => setPin(event.target.value.replace(/\D/g, '').slice(0, 6))}
        />
      </label>

      {mode === 'setup' ? (
        <label className="byok-field">
          <span className="status">{messages.vaultPinConfirmLabel}</span>
          <input
            name="vaultPinConfirm"
            type="password"
            inputMode="numeric"
            pattern="[0-9]{4,6}"
            maxLength={6}
            autoComplete="off"
            required
            value={confirmPin}
            placeholder={messages.vaultPinPlaceholder}
            onChange={(event) =>
              setConfirmPin(event.target.value.replace(/\D/g, '').slice(0, 6))
            }
          />
        </label>
      ) : null}

      {error ? <p className="status status-error">{error}</p> : null}

      <button className="button" type="submit" disabled={busy}>
        {mode === 'setup'
          ? busy
            ? messages.vaultSettingUp
            : messages.vaultSetupButton
          : busy
            ? messages.vaultUnlocking
            : messages.vaultUnlockButton}
      </button>
    </form>
  );
}
