'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Locale, Messages } from '@mindloom/shared';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';

export function CapturePanel({
  locale,
  messages,
}: {
  locale: Locale;
  messages: Messages;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [state, setState] = useState<SaveState>('idle');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mutationIdRef = useRef<string | null>(null);

  const close = useCallback(() => {
    setOpen(false);
    setState('idle');
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === 'Escape') {
        close();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [close]);

  useEffect(() => {
    if (open) {
      textareaRef.current?.focus();
    }
  }, [open]);

  async function save() {
    const cleanText = text.trim();
    if (!cleanText || state === 'saving') {
      return;
    }

    if (!mutationIdRef.current) {
      mutationIdRef.current = crypto.randomUUID();
    }

    setState('saving');

    try {
      const response = await fetch('/api/capture', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          text: cleanText,
          clientMutationId: mutationIdRef.current,
          locale,
        }),
      });

      if (!response.ok) {
        throw new Error(`CAPTURE_REQUEST_FAILED_${response.status}`);
      }

      mutationIdRef.current = null;
      setText('');
      setState('saved');
      router.refresh();
    } catch {
      setState('error');
    }
  }

  return (
    <section className="card capture-panel">
      <p className="status">{messages.captureHint}</p>
      <button className="button" type="button" onClick={() => setOpen(true)}>
        Ctrl + K
      </button>

      {state === 'saved' ? <p className="status status-success">{messages.saved}</p> : null}
      {state === 'error' ? <p className="status status-error">{messages.saveFailed}</p> : null}

      {open ? (
        <div className="palette-backdrop" role="presentation" onMouseDown={close}>
          <div
            className="card palette"
            role="dialog"
            aria-modal="true"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <textarea
              ref={textareaRef}
              className="textarea"
              value={text}
              placeholder={messages.capturePlaceholder}
              onChange={(event) => setText(event.target.value)}
              onKeyDown={(event) => {
                if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
                  event.preventDefault();
                  void save();
                }
              }}
            />
            <div className="topbar" style={{ marginTop: 16, marginBottom: 0 }}>
              <span className="status">Ctrl/Cmd + Enter</span>
              <div>
                <button className="button button-secondary" type="button" onClick={close}>
                  ESC
                </button>
                <span> </span>
                <button
                  className="button"
                  type="button"
                  disabled={!text.trim() || state === 'saving'}
                  onClick={save}
                >
                  {state === 'saving' ? messages.saving : messages.save}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
