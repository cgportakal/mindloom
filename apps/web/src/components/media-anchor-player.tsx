'use client';

import Link from 'next/link';
import { useActionState, useEffect, useId, useRef, useState } from 'react';
import type { Messages } from '@mindloom/shared';
import { createAttachmentAnchor } from '../app/media/actions';
import { MAX_ANCHOR_NOTE_LENGTH, type AnchorActionState } from '../lib/media-anchor';
import { formatDurationSeconds } from '../lib/media';

const initialState: AnchorActionState = { status: 'idle' };

export interface AnchorTarget {
  id: string;
  title: string;
}

export interface MediaAnchorItem {
  id: string;
  timestampSeconds: number;
  note: string;
  ideaId: string | null;
  ideaTitle: string;
}

function formatStamp(seconds: number): string {
  return formatDurationSeconds(seconds) ?? '0:00';
}

export function MediaAnchorPlayer({
  attachmentId,
  src,
  messages,
  targets,
  anchors,
  initialSeekSeconds,
}: {
  attachmentId: string;
  src: string;
  messages: Messages;
  targets: AnchorTarget[];
  anchors: MediaAnchorItem[];
  initialSeekSeconds: number | null;
}) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [currentSeconds, setCurrentSeconds] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [pickedSeconds, setPickedSeconds] = useState(0);
  const [note, setNote] = useState('');
  const [state, formAction, pending] = useActionState(createAttachmentAnchor, initialState);
  const noteId = useId();
  const targetId = useId();

  useEffect(() => {
    if (initialSeekSeconds === null) {
      return;
    }

    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    const applySeek = () => {
      audio.currentTime = initialSeekSeconds;
      void audio.play().catch(() => {
        // Autoplay may be blocked; the user can start playback manually.
      });
    };

    if (audio.readyState >= 1) {
      applySeek();
      return;
    }

    audio.addEventListener('loadedmetadata', applySeek, { once: true });
    audio.load();
    return () => audio.removeEventListener('loadedmetadata', applySeek);
  }, [initialSeekSeconds]);

  useEffect(() => {
    if (state.status === 'success') {
      setNote('');
      setFormOpen(false);
    }
  }, [state]);

  const errorMessage =
    state.status === 'error'
      ? state.code === 'EMPTY_NOTE'
        ? messages.mediaAnchorEmpty
        : state.code === 'NOTE_TOO_LONG'
          ? messages.mediaAnchorTooLong
          : state.code === 'UNAUTHENTICATED'
            ? messages.mediaAnchorUnauthenticated
            : messages.mediaAnchorError
      : null;

  const seekTo = (seconds: number) => {
    const audio = audioRef.current;
    if (!audio) {
      return;
    }

    audio.currentTime = seconds;
    void audio.play().catch(() => {
      // Keep the seek even when playback is blocked.
    });
  };

  return (
    <div className="media-anchor-shell">
      <audio
        ref={audioRef}
        className="media-audio"
        controls
        preload="none"
        src={src}
        onTimeUpdate={(event) => setCurrentSeconds(Math.floor(event.currentTarget.currentTime))}
        onSeeked={(event) => setCurrentSeconds(Math.floor(event.currentTarget.currentTime))}
      />

      <div className="media-anchor-toolbar">
        <span className="media-anchor-time">{formatStamp(currentSeconds)}</span>
        <button
          type="button"
          className="button-secondary"
          onClick={() => {
            setPickedSeconds(Math.floor(audioRef.current?.currentTime ?? currentSeconds));
            setFormOpen((open) => !open);
          }}
        >
          {messages.mediaAnchorAction}
        </button>
      </div>

      {formOpen ? (
        <form className="media-anchor-form" action={formAction}>
          <input type="hidden" name="attachmentId" value={attachmentId} />
          <input type="hidden" name="timestampSeconds" value={pickedSeconds} />

          <div className="media-anchor-form-heading">
            <strong>{messages.mediaAnchorFormTitle}</strong>
            <span className="media-anchor-time">{formatStamp(pickedSeconds)}</span>
          </div>

          <label className="status" htmlFor={noteId}>
            {messages.mediaAnchorNoteLabel}
          </label>
          <textarea
            id={noteId}
            className="textarea"
            name="note"
            value={note}
            maxLength={MAX_ANCHOR_NOTE_LENGTH}
            placeholder={messages.mediaAnchorNotePlaceholder}
            onChange={(event) => setNote(event.target.value)}
          />

          <label className="status" htmlFor={targetId}>
            {messages.mediaAnchorTargetLabel}
          </label>
          <select id={targetId} className="input" name="targetIdeaId" defaultValue="">
            <option value="">{messages.mediaAnchorTargetNew}</option>
            {targets.map((target) => (
              <option key={target.id} value={target.id}>
                {target.title.trim() || messages.untitledIdea}
              </option>
            ))}
          </select>

          <div className="media-anchor-form-actions">
            {errorMessage ? (
              <span className="status status-error">{errorMessage}</span>
            ) : (
              <span />
            )}
            <button className="button" type="submit" disabled={pending || !note.trim()}>
              {pending ? messages.mediaAnchorSubmitting : messages.mediaAnchorSubmit}
            </button>
          </div>
        </form>
      ) : null}

      {state.status === 'success' ? (
        <p className="status media-anchor-success">
          {messages.mediaAnchorSuccess}{' '}
          <Link href={`/ideas/${state.ideaId}`}>{messages.mediaAnchorOpenIdea}</Link>
        </p>
      ) : null}

      {anchors.length > 0 ? (
        <ul className="media-anchor-list">
          {anchors.map((anchor) => (
            <li className="media-anchor-chip" key={anchor.id}>
              <button
                type="button"
                className="media-anchor-jump"
                onClick={() => seekTo(anchor.timestampSeconds)}
              >
                {formatStamp(anchor.timestampSeconds)}
              </button>
              <span className="media-anchor-note">{anchor.note}</span>
              {anchor.ideaId ? (
                <Link className="media-download" href={`/ideas/${anchor.ideaId}`}>
                  {anchor.ideaTitle.trim() || messages.untitledIdea}
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
