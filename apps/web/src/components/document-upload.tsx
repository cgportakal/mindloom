'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Messages } from '@mindloom/shared';
import {
  DOCUMENT_UPLOAD_ACCEPT,
  MAX_DOCUMENT_UPLOAD_BYTES,
} from '../lib/document-upload';

type UploadState = 'idle' | 'uploading' | 'error';

export function DocumentUpload({
  ideaId,
  messages,
}: {
  ideaId: string;
  messages: Messages;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<UploadState>('idle');
  const [error, setError] = useState<string | null>(null);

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

    const formData = new FormData();
    formData.append('nodeId', ideaId);
    formData.append('file', file);

    try {
      const response = await fetch('/api/documents', {
        method: 'POST',
        body: formData,
      });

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
      setState('error');
      setError(messages.documentUploadError);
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
      {error ? <span className="status status-error">{error}</span> : null}
    </div>
  );
}
