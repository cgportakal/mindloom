'use client';

import { useActionState } from 'react';
import type { Messages } from '@mindloom/shared';
import { addArticleFromUrl } from '../app/reader/actions';
import type { ReaderActionErrorCode, ReaderActionState } from '../lib/reader-action';

const initialState: ReaderActionState = { status: 'idle' };

function errorMessage(code: ReaderActionErrorCode, messages: Messages): string {
  switch (code) {
    case 'INVALID_URL':
    case 'BLOCKED_HOST':
      return messages.readerErrorBlocked;
    case 'NOT_HTML':
      return messages.readerErrorNotHtml;
    case 'EXTRACT_FAILED':
    case 'TOO_LARGE':
      return messages.readerErrorExtract;
    case 'FETCH_FAILED':
      return messages.readerErrorFetch;
    case 'UNAUTHENTICATED':
      return messages.readerErrorUnauthenticated;
    default:
      return messages.readerErrorGeneric;
  }
}

export function ArticleLinkForm({ messages }: { messages: Messages }) {
  const [state, formAction, pending] = useActionState(addArticleFromUrl, initialState);

  return (
    <form className="article-link-form" action={formAction}>
      <label className="status" htmlFor="article-url">
        {messages.readerAddLabel}
      </label>
      <div className="article-link-row">
        <input
          id="article-url"
          className="input"
          name="url"
          type="url"
          inputMode="url"
          placeholder={messages.readerAddPlaceholder}
          autoComplete="off"
          required
        />
        <button className="button" type="submit" disabled={pending}>
          {pending ? messages.readerAdding : messages.readerAddAction}
        </button>
      </div>
      {state.status === 'error' ? (
        <span className="status status-error">{errorMessage(state.code, messages)}</span>
      ) : null}
    </form>
  );
}
