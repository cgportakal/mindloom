'use client';

import { useState, useTransition } from 'react';
import type { Messages } from '@mindloom/shared';
import type { AiCredentialActionResult } from '../lib/ai-credentials';
import { deleteAiCredential, saveAiCredential } from '../app/settings/ai/actions';

const PROVIDERS = ['gemini', 'openai', 'openrouter'] as const;

function errorMessageFor(result: AiCredentialActionResult, messages: Messages): string | null {
  if (result.status !== 'error') {
    return null;
  }
  switch (result.code) {
    case 'INVALID_PROVIDER':
      return messages.byokErrorInvalidProvider;
    case 'INVALID_KEY':
      return messages.byokErrorInvalidKey;
    case 'INVALID_MODEL':
      return messages.byokErrorInvalidModel;
    case 'INVALID_LABEL':
      return messages.byokErrorInvalidLabel;
    case 'UNAUTHENTICATED':
      return messages.byokErrorUnauthenticated;
    default:
      return messages.byokErrorFailed;
  }
}

export function DeleteAiCredentialForm({
  provider,
  workspaceId,
  deleteLabel,
  messages,
}: {
  provider: string;
  workspaceId: string;
  deleteLabel: string;
  messages: Messages;
}) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      const result = await deleteAiCredential(formData);
      setError(errorMessageFor(result, messages));
    });
  }

  return (
    <form action={handleSubmit}>
      <input type="hidden" name="provider" value={provider} />
      <input type="hidden" name="workspaceId" value={workspaceId} />
      <button className="serendipity-button" type="submit" disabled={pending}>
        {pending ? messages.mobileDeleting : deleteLabel}
      </button>
      {error ? <p className="status status-error">{error}</p> : null}
    </form>
  );
}

export function AiCredentialForm({
  messages,
  workspaceId,
}: {
  messages: Messages;
  workspaceId: string;
}) {
  const [result, setResult] = useState<AiCredentialActionResult | null>(null);
  const [pending, startTransition] = useTransition();

  function handleSubmit(formData: FormData) {
    startTransition(async () => {
      setResult(await saveAiCredential(formData));
    });
  }

  const error = result ? errorMessageFor(result, messages) : null;

  return (
    <form action={handleSubmit} className="byok-form">
      <input type="hidden" name="workspaceId" value={workspaceId} />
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

      <button className="serendipity-button primary" type="submit" disabled={pending}>
        {pending ? messages.saving : messages.byokSave}
      </button>

      {result?.status === 'success' ? (
        <p className="status status-success">{messages.byokSaved}</p>
      ) : null}
      {error ? <p className="status status-error">{error}</p> : null}
    </form>
  );
}
