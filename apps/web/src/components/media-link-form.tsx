'use client';

import { useActionState } from 'react';
import type { Messages } from '@mindloom/shared';
import { addMediaLink } from '../app/media/link-actions';
import type { MediaLinkActionErrorCode, MediaLinkActionState } from '../lib/media-embed';

const initialState: MediaLinkActionState = { status: 'idle' };

function errorMessage(code: MediaLinkActionErrorCode, messages: Messages): string {
  switch (code) {
    case 'INVALID_URL':
      return messages.mediaLinkInvalid;
    case 'UNSUPPORTED':
      return messages.mediaLinkUnsupported;
    case 'UNAUTHENTICATED':
      return messages.readerErrorUnauthenticated;
    default:
      return messages.mediaLinkError;
  }
}

export function MediaLinkForm({ messages }: { messages: Messages }) {
  const [state, formAction, pending] = useActionState(addMediaLink, initialState);

  return (
    <form className="article-link-form" action={formAction}>
      <label className="status" htmlFor="media-link-url">
        {messages.mediaLinkLabel}
      </label>
      <div className="article-link-row">
        <input
          id="media-link-url"
          className="input"
          name="url"
          type="url"
          inputMode="url"
          placeholder={messages.mediaLinkPlaceholder}
          autoComplete="off"
          required
        />
        <button className="button" type="submit" disabled={pending}>
          {pending ? messages.mediaLinkSubmitting : messages.mediaLinkSubmit}
        </button>
      </div>
      {state.status === 'error' ? (
        <span className="status status-error">{errorMessage(state.code, messages)}</span>
      ) : null}
      {state.status === 'success' ? (
        <span className="status status-success">{messages.mediaLinkSuccess}</span>
      ) : null}
    </form>
  );
}
