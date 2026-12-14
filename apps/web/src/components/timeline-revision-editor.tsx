'use client';

import { useActionState, useEffect, useState } from 'react';
import type { Messages } from '@mindloom/shared';
import {
  addTimelineRevisionAction,
  type RevisionActionState,
} from '../app/ideas/[id]/revision-actions';

const initialState: RevisionActionState = { status: 'idle' };

export function TimelineRevisionEditor({
  ideaId,
  entryId,
  initialText,
  messages,
}: {
  ideaId: string;
  entryId: string;
  initialText: string;
  messages: Messages;
}) {
  const [state, formAction, pending] = useActionState(addTimelineRevisionAction, initialState);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(initialText);

  useEffect(() => {
    if (state.status === 'success') {
      setEditing(false);
    }
  }, [state]);

  if (!editing) {
    return (
      <button
        type="button"
        className="button button-secondary timeline-revision-button"
        onClick={() => setEditing(true)}
      >
        {messages.editIdea}
      </button>
    );
  }

  const errorMessage =
    state.status === 'error'
      ? state.code === 'EMPTY_REVISION'
        ? messages.mobileRevisionEmpty
        : state.code === 'REVISION_TOO_LONG'
          ? messages.mobileDocumentTooLong
          : messages.saveFailed
      : null;

  return (
    <form className="timeline-revision-form" action={formAction}>
      <input type="hidden" name="ideaId" value={ideaId} />
      <input type="hidden" name="entryId" value={entryId} />
      <textarea
        className="textarea timeline-revision-textarea"
        name="text"
        value={text}
        maxLength={50_000}
        onChange={(event) => setText(event.target.value)}
      />
      <div className="note-actions">
        {errorMessage ? (
          <span className="status status-error">{errorMessage}</span>
        ) : (
          <span />
        )}
        <div className="button-row">
          <button
            type="button"
            className="button button-secondary"
            onClick={() => {
              setEditing(false);
              setText(initialText);
            }}
            disabled={pending}
          >
            {messages.cancel}
          </button>
          <button className="button" type="submit" disabled={pending || !text.trim()}>
            {pending ? messages.saving : messages.save}
          </button>
        </div>
      </div>
    </form>
  );
}
