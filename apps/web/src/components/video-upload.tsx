'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Messages } from '@mindloom/shared';
import { MAX_VIDEO_UPLOAD_BYTES, VIDEO_UPLOAD_ACCEPT } from '../lib/video-upload';

type UploadState = 'idle' | 'uploading' | 'error';

export function VideoUpload({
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

    if (file.size > MAX_VIDEO_UPLOAD_BYTES) {
      setState('error');
      setError(messages.videoUploadTooLarge);
      return;
    }

    setState('uploading');
    setError(null);

    const formData = new FormData();
    formData.append('nodeId', ideaId);
    formData.append('file', file);

    try {
      const response = await fetch('/api/videos', {
        method: 'POST',
        body: formData,
      });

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
      setState('error');
      setError(messages.videoUploadError);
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
      {error ? <span className="status status-error">{error}</span> : null}
    </div>
  );
}
