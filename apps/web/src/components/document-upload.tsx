'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Messages } from '@mindloom/shared';
import {
  DOCUMENT_UPLOAD_ACCEPT,
  MAX_DOCUMENT_UPLOAD_BYTES,
} from '../lib/document-upload';

type UploadState = 'idle' | 'uploading' | 'error';
const UPLOAD_TIMEOUT_MS = 60_000;

export function DocumentUpload({
  ideaId,
  messages,
}: {
  ideaId: string;
  messages: Messages;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const mountedRef = useRef(true);
  const [state, setState] = useState<UploadState>('idle');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      abortRef.current?.abort();
      abortRef.current = null;
    };
  }, []);

  function cancelUpload() {
    abortRef.current?.abort();
    abortRef.current = null;
    if (mountedRef.current) {
      setState('idle');
      setError(null);
    }
  }

  async function handleFile(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';

    if (!file) {
      return;
    }

    if (file.size > MAX_DOCUMENT_UPLOAD_BYTES) {
      setState('error');
      setError(messages.documentUploadTooLarge);
      return;
    }

    setState('uploading');
    setError(null);

    const params = new URLSearchParams({ nodeId: ideaId, fileName: file.name });

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, UPLOAD_TIMEOUT_MS);

    try {
      const response = await fetch(`/api/documents?${params.toString()}`, {
        method: 'POST',
        headers: { 'Content-Type': file.type || 'application/octet-stream' },
        body: file,
        signal: controller.signal,
      });

      if (!mountedRef.current) {
        return;
      }

      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        setState('error');
        setError(
          payload.error === 'DOCUMENT_TOO_LARGE'
            ? messages.documentUploadTooLarge
            : payload.error === 'UNSUPPORTED_DOCUMENT'
              ? messages.documentUploadUnsupported
              : messages.documentUploadError,
        );
        return;
      }

      setState('idle');
      router.refresh();
    } catch {
      if (!mountedRef.current) {
        return;
      }
      if (controller.signal.aborted && !timedOut) {
        return;
      }
      setState('error');
      setError(messages.documentUploadError);
    } finally {
      window.clearTimeout(timeoutId);
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  }

  return (
    <div className="document-upload">
      <input
        ref={inputRef}
        type="file"
        accept={DOCUMENT_UPLOAD_ACCEPT}
        hidden
        onChange={(event) => void handleFile(event)}
      />
      <button
        type="button"
        className="button button-secondary"
        disabled={state === 'uploading'}
        onClick={() => inputRef.current?.click()}
      >
        {state === 'uploading' ? messages.documentUploading : messages.documentUpload}
      </button>
      {state === 'uploading' ? (
        <button type="button" className="button button-secondary" onClick={cancelUpload}>
          {messages.mobileCancel}
        </button>
      ) : null}
      {error ? (
        <span className="status status-error" role="alert" aria-live="assertive">
          {error}
        </span>
      ) : null}
    </div>
  );
}
