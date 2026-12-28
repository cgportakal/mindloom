import * as FileSystem from 'expo-file-system/legacy';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { MediaBucket } from './media';

export const MEDIA_UPLOAD_TIMEOUT_MS = 180_000;

export interface UploadPersistedMediaParams {
  supabase: SupabaseClient;
  bucket: MediaBucket;
  storagePath: string;
  fileUri: string;
  mimeType: string;
  maxBytes: number;
  timeoutMs?: number;
}

export interface UploadPersistedMediaResult {
  sizeBytes: number;
}

function codedError(code: string, status?: number): Error & { code: string; status?: number } {
  const error = new Error(code) as Error & { code: string; status?: number };
  error.code = code;
  if (typeof status === 'number') {
    error.status = status;
  }
  return error;
}

/**
 * Uploads a captured file without loading it into JS memory. The local file is
 * streamed natively to a short-lived Supabase signed upload URL, with a size
 * guard before any network request and a hard timeout that cancels the task.
 */
export async function uploadPersistedMedia(params: UploadPersistedMediaParams): Promise<UploadPersistedMediaResult> {
  const { supabase, bucket, storagePath, fileUri, mimeType, maxBytes } = params;
  const timeoutMs = params.timeoutMs ?? MEDIA_UPLOAD_TIMEOUT_MS;

  const fileInfo = await FileSystem.getInfoAsync(fileUri);
  if (!fileInfo.exists) {
    throw codedError('MEDIA_FILE_MISSING');
  }

  const sizeBytes = typeof fileInfo.size === 'number' ? fileInfo.size : 0;
  if (sizeBytes > maxBytes) {
    throw codedError('MEDIA_TOO_LARGE');
  }

  const { data: signed, error: signError } = await supabase.storage
    .from(bucket)
    .createSignedUploadUrl(storagePath, { upsert: true });

  if (signError || !signed?.signedUrl) {
    throw signError ?? codedError('UPLOAD_URL_FAILED');
  }

  const task = FileSystem.createUploadTask(signed.signedUrl, fileUri, {
    httpMethod: 'PUT',
    uploadType: FileSystem.FileSystemUploadType.BINARY_CONTENT,
    headers: {
      'content-type': mimeType,
      'cache-control': 'max-age=3600',
      'x-upsert': 'true',
    },
  });

  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    void task.cancelAsync().catch(() => undefined);
  }, timeoutMs);

  let result: FileSystem.FileSystemUploadResult | undefined | null;
  try {
    result = await task.uploadAsync();
  } catch (error) {
    if (timedOut) {
      throw codedError('UPLOAD_TIMEOUT');
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }

  if (timedOut) {
    throw codedError('UPLOAD_TIMEOUT');
  }
  if (!result) {
    throw codedError('UPLOAD_CANCELLED');
  }
  if (result.status < 200 || result.status >= 300) {
    if (result.status === 413) {
      throw codedError('MEDIA_TOO_LARGE', 413);
    }
    throw codedError('UPLOAD_FAILED', result.status);
  }

  return { sizeBytes };
}
