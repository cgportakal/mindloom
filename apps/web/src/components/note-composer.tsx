'use client';

import { useActionState, useEffect, useId, useState } from 'react';
import type { Messages } from '@mindloom/shared';
import { addIdeaNote } from '../app/ideas/[id]/note-actions';
import { MAX_NOTE_LENGTH, type NoteActionState } from '../lib/note';

const initialState: NoteActionState = { status: 'idle' };

export function NoteComposer({
  ideaId,
  messages,
}: {
  ideaId: string;
  messages: Messages;
}) {
  const [state, formAction, pending] = useActionState(addIdeaNote, initialState);
  const [text, setText] = useState('');
  const fieldId = useId();

  useEffect(() => {
    if (state.status === 'success') {
      setText('');
    }
  }, [state]);

  const errorMessage =
    state.status === 'error'
      ? state.code === 'EMPTY_NOTE'
        ? messages.noteEmpty
        : state.code === 'NOTE_TOO_LONG'
          ? messages.noteTooLong
          : messages.noteAddFailed
      : null;

  return (
    <form className="note-composer" action={formAction}>
      <input type="hidden" name="ideaId" value={ideaId} />
      <label className="status" htmlFor={fieldId}>
        {messages.noteComposerLabel}
      </label>
      <textarea
        id={fieldId}
        className="textarea"
        name="text"
        value={text}
        maxLength={MAX_NOTE_LENGTH}
        placeholder={messages.notePlaceholder}
        onChange={(event) => setText(event.target.value)}
      />
      <div className="note-actions">
        {errorMessage ? (
          <span className="status status-error">{errorMessage}</span>
        ) : (
          <span />
        )}
        <button className="button" type="submit" disabled={pending || !text.trim()}>
          {pending ? messages.noteAdding : messages.noteAdd}
        </button>
      </div>
    </form>
  );
}
