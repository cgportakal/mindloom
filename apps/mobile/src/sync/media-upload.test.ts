import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';

const h = vi.hoisted(() => ({
  getInfoAsync: vi.fn(),
  createUploadTask: vi.fn(),
  cancelAsync: vi.fn(async () => undefined),
  taskUploadAsync: vi.fn(),
}));

vi.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///docs/',
  FileSystemUploadType: { BINARY_CONTENT: 0 },
  getInfoAsync: h.getInfoAsync,
  createUploadTask: h.createUploadTask,
}));

import { uploadPersistedMedia } from './media-upload';

function createSupabase(overrides: {
  error?: { message: string; status?: number } | null;
  signedUrl?: string | null;
} = {}) {
  const createSignedUploadUrl = vi.fn(async () => ({
    data: overrides.signedUrl === null
      ? null
      : { signedUrl: overrides.signedUrl ?? 'https://storage.test/object/upload/sign/bucket/path?token=t', path: 'bucket/path', token: 't' },
    error: overrides.error ?? null,
  }));
  const from = vi.fn(() => ({ createSignedUploadUrl }));
  const supabase = { storage: { from } } as unknown as SupabaseClient;
  return { supabase, from, createSignedUploadUrl };
}

describe('uploadPersistedMedia', () => {
  beforeEach(() => {
    h.getInfoAsync.mockReset();
    h.createUploadTask.mockReset();
    h.taskUploadAsync.mockReset();
    h.cancelAsync.mockReset();
    h.createUploadTask.mockReturnValue({
      uploadAsync: h.taskUploadAsync,
      cancelAsync: h.cancelAsync,
    });
  });

  it('streams the local file natively through a signed upload URL with the required headers', async () => {
    h.getInfoAsync.mockResolvedValue({ exists: true, size: 2048 });
    h.taskUploadAsync.mockResolvedValue({ status: 200, body: '{}', headers: {}, mimeType: null });
    const { supabase, from, createSignedUploadUrl } = createSupabase();

    const result = await uploadPersistedMedia({
      supabase,
      bucket: 'audio-notes',
      storagePath: 'ws/node/cap.m4a',
      fileUri: 'file:///docs/mindloom-media/cap.m4a',
      mimeType: 'audio/mp4',
      maxBytes: 1024 * 1024,
    });

    expect(result).toEqual({ sizeBytes: 2048 });
    expect(from).toHaveBeenCalledWith('audio-notes');
    expect(createSignedUploadUrl).toHaveBeenCalledWith('ws/node/cap.m4a', { upsert: true });
    expect(h.createUploadTask).toHaveBeenCalledWith(
      'https://storage.test/object/upload/sign/bucket/path?token=t',
      'file:///docs/mindloom-media/cap.m4a',
      expect.objectContaining({
        httpMethod: 'PUT',
        uploadType: 0,
        headers: expect.objectContaining({
          'content-type': 'audio/mp4',
          'x-upsert': 'true',
        }),
      }),
    );
    expect(h.cancelAsync).not.toHaveBeenCalled();
  });

  it('rejects oversized files before requesting a signed URL or starting an upload', async () => {
    h.getInfoAsync.mockResolvedValue({ exists: true, size: 5000 });
    const { supabase, from, createSignedUploadUrl } = createSupabase();

    await expect(
      uploadPersistedMedia({
        supabase,
        bucket: 'documents',
        storagePath: 'ws/node/cap.pdf',
        fileUri: 'file:///docs/mindloom-media/cap.pdf',
        mimeType: 'application/pdf',
        maxBytes: 1000,
      }),
    ).rejects.toMatchObject({ code: 'MEDIA_TOO_LARGE' });

    expect(from).not.toHaveBeenCalled();
    expect(createSignedUploadUrl).not.toHaveBeenCalled();
    expect(h.createUploadTask).not.toHaveBeenCalled();
  });

  it('cancels the native upload task and reports a timeout', async () => {
    vi.useFakeTimers();
    try {
      h.getInfoAsync.mockResolvedValue({ exists: true, size: 10 });
      h.taskUploadAsync.mockImplementation(
        () => new Promise((resolve) => {
          h.cancelAsync.mockImplementation(async () => {
            resolve(null);
          });
        }),
      );
      const { supabase } = createSupabase();

      const promise = uploadPersistedMedia({
        supabase,
        bucket: 'visual-captures',
        storagePath: 'ws/node/cap.jpg',
        fileUri: 'file:///docs/mindloom-media/cap.jpg',
        mimeType: 'image/jpeg',
        maxBytes: 1000,
        timeoutMs: 25,
      });
      const assertion = expect(promise).rejects.toMatchObject({ code: 'UPLOAD_TIMEOUT' });

      await vi.advanceTimersByTimeAsync(25);
      await assertion;
      expect(h.cancelAsync).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it('maps non-2xx storage responses to a typed status error', async () => {
    h.getInfoAsync.mockResolvedValue({ exists: true, size: 10 });
    h.taskUploadAsync.mockResolvedValue({ status: 503, body: '', headers: {}, mimeType: null });
    const { supabase } = createSupabase();

    await expect(
      uploadPersistedMedia({
        supabase,
        bucket: 'visual-captures',
        storagePath: 'ws/node/cap.jpg',
        fileUri: 'file:///docs/mindloom-media/cap.jpg',
        mimeType: 'image/jpeg',
        maxBytes: 1000,
      }),
    ).rejects.toMatchObject({ code: 'UPLOAD_FAILED', status: 503 });
  });
});
