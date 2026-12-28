'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Messages } from '@mindloom/shared';
import { MAX_VIDEO_UPLOAD_BYTES, VIDEO_UPLOAD_ACCEPT } from '../lib/video-upload';

type UploadState = 'idle' | 'uploading' | 'error';
const UPLOAD_TIMEOUT_MS = 60_000;

export function VideoUpload({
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

    if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
      setState('error');
      setError(messages.videoUploadTooLarge);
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
      const response = await fetch(`/api/videos?${params.toString()}`, {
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
          payload.error === 'VIDEO_TOO_LARGE'
            ? messages.videoUploadTooLarge
            : payload.error === 'UNSUPPORTED_VIDEO'
              ? messages.videoUploadUnsupported
              : messages.videoUploadError,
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
      setError(messages.videoUploadError);
    } finally {
      window.clearTimeout(timeoutId);
      if (abortRef.current === controller) {
        abortRef.current = null;
      }
    }
  }

  return (
    <div className="document-upload video-upload">
      <input
        ref={inputRef}
        type="file"
        accept={VIDEO_UPLOAD_ACCEPT}
        hidden
        onChange={(event) => void handleFile(event)}
      />
      <button
        type="button"
        className="button button-secondary"
        disabled={state === 'uploading'}
        onClick={() => inputRef.current?.click()}
      >
        {state === 'uploading' ? messages.videoUploading : messages.videoUpload}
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
