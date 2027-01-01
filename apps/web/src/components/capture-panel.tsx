'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Locale, Messages } from '@mindloom/shared';
import { LiveStatus } from './live-status';

type SaveState = 'idle' | 'saving' | 'saved' | 'error';
const CAPTURE_TIMEOUT_MS = 20_000;

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

function focusableElements(container: HTMLElement): HTMLElement[] {
  return Array.from(
    container.querySelectorAll<HTMLElement>(
      'button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((element) => element.tabIndex !== -1);
}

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
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const mutationIdRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  const close = useCallback(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    mutationIdRef.current = null;
    setOpen(false);
    setState('idle');
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        if (event.repeat || isEditableTarget(event.target)) {
          return;
        }
        event.preventDefault();
        setOpen(true);
      }
      if (event.key === 'Escape' && open) {
        event.preventDefault();
        close();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [close, open]);

  useEffect(() => {
    if (!open) {
      return;
    }

    previousFocusRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    textareaRef.current?.focus();

    return () => {
      const previous = previousFocusRef.current;
      previousFocusRef.current = null;
      if (previous && document.contains(previous)) {
        previous.focus();
      }
    };
  }, [open]);

  function handleDialogKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'Tab') {
      return;
    }
    const dialog = dialogRef.current;
    if (!dialog) {
      return;
    }
    const focusable = focusableElements(dialog);
    if (focusable.length === 0) {
      event.preventDefault();
      return;
    }
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  async function save() {
    const cleanText = text.trim();
    if (!cleanText || state === 'saving') {
      return;
    }

    if (!mutationIdRef.current) {
      mutationIdRef.current = crypto.randomUUID();
    }

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CAPTURE_TIMEOUT_MS);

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
        signal: controller.signal,
      });

      if (!response.ok) {
        throw new Error(`CAPTURE_REQUEST_FAILED_${response.status}`);
      }

      if (!mountedRef.current) {
        return;
      }
      mutationIdRef.current = null;
      setText('');
      setState('saved');
      router.refresh();
    } catch {
      if (!mountedRef.current) {
        return;
      }
      if (controller.signal.aborted && !timedOut) {
        return;
      }
      setState('error');
    } finally {
      window.clearTimeout(timeoutId);
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  }

  return (
    <section className="card capture-panel">
      <p className="status">{messages.captureHint}</p>
      <button className="button" type="button" onClick={() => setOpen(true)}>
        Ctrl + K
      </button>

      {state === 'saved' ? <LiveStatus message={messages.saved} tone="success" /> : null}
      {state === 'error' ? (
        <LiveStatus
          message={messages.saveFailed}
          tone="error"
          retryLabel={messages.mobileRetry}
          onRetry={() => void save()}
        />
      ) : null}

      {open ? (
        <div className="palette-backdrop" role="presentation" onMouseDown={close}>
          <div
            ref={dialogRef}
            className="card palette"
            role="dialog"
            aria-modal="true"
            onMouseDown={(event) => event.stopPropagation()}
            onKeyDown={handleDialogKeyDown}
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
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={close}
                  aria-label={messages.mobileCancel}
                >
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
