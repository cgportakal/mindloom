'use client';

import { useActionState, useEffect, useId, useState } from 'react';
import type { Messages } from '@mindloom/shared';
import { updateIdeaDocument } from '../app/ideas/[id]/document-actions';
import {
  MAX_DOCUMENT_LENGTH,
  MAX_TITLE_LENGTH,
  type DocumentActionState,
} from '../lib/document';
import { getIdeaTitle } from '../lib/ideas';

const initialState: DocumentActionState = { status: 'idle' };

export function IdeaDocument({
  ideaId,
  initialTitle,
  initialContent,
  messages,
}: {
  ideaId: string;
  initialTitle: string;
  initialContent: string;
  messages: Messages;
}) {
  const [state, formAction, pending] = useActionState(updateIdeaDocument, initialState);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(initialTitle);
  const [content, setContent] = useState(initialContent);
  const titleId = useId();
  const contentId = useId();

  useEffect(() => {
    if (state.status === 'success') {
      setEditing(false);
    }
  }, [state]);

  useEffect(() => {
    if (!editing) {
      setTitle(initialTitle);
      setContent(initialContent);
    }
  }, [initialTitle, initialContent, editing]);

  function cancel() {
    setTitle(initialTitle);
    setContent(initialContent);
    setEditing(false);
  }

  const displayTitle = getIdeaTitle(initialTitle, initialContent) || messages.untitledIdea;
  const errorMessage =
    state.status === 'error'
      ? state.code === 'EMPTY_CONTENT'
        ? messages.documentContentEmpty
        : state.code === 'CONTENT_TOO_LONG'
          ? messages.documentTooLong
          : state.code === 'TITLE_TOO_LONG'
            ? messages.titleTooLong
            : messages.documentSaveFailed
      : null;

  if (!editing) {
    return (
      <div>
        <div className="document-heading">
          <h1 className="idea-title">{displayTitle}</h1>
          <button
            className="button button-secondary"
            type="button"
            onClick={() => setEditing(true)}
          >
            {messages.editIdea}
          </button>
        </div>

        <h2 className="panel-title">{messages.documentTitle}</h2>
        <div className="document-body">{initialContent}</div>
      </div>
    );
  }

  return (
    <form className="document-editor" action={formAction}>
      <input type="hidden" name="ideaId" value={ideaId} />

      <label className="status" htmlFor={titleId}>
        {messages.ideaTitleLabel}
      </label>
      <input
        id={titleId}
        className="input"
        name="title"
        value={title}
        maxLength={MAX_TITLE_LENGTH}
        placeholder={messages.ideaTitlePlaceholder}
        onChange={(event) => setTitle(event.target.value)}
      />

      <label className="status" htmlFor={contentId}>
        {messages.documentTitle}
      </label>
      <textarea
        id={contentId}
        className="textarea document-editor-textarea"
        name="content"
        value={content}
        maxLength={MAX_DOCUMENT_LENGTH}
        onChange={(event) => setContent(event.target.value)}
      />

      <div className="note-actions">
        {errorMessage ? (
          <span className="status status-error">{errorMessage}</span>
        ) : (
          <span />
        )}
        <div className="button-row">
          <button
            className="button button-secondary"
            type="button"
            onClick={cancel}
            disabled={pending}
          >
            {messages.cancel}
          </button>
          <button className="button" type="submit" disabled={pending || !content.trim()}>
            {pending ? messages.saving : messages.save}
          </button>
        </div>
      </div>
    </form>
  );
}
