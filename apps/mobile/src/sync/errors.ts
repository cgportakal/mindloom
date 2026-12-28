import { MAX_SYNC_ATTEMPTS } from './backoff';

export interface SyncErrorLike {
  message?: string;
  code?: string;
  status?: number;
}

export interface NormalizedSyncError {
  code: string;
  message: string;
  kind: 'transient' | 'permanent';
}

export function classifySyncError(
  error: SyncErrorLike,
  attemptCount = 1,
): 'transient' | 'permanent' {
  if (Number.isFinite(attemptCount) && attemptCount >= MAX_SYNC_ATTEMPTS) {
    return 'permanent';
  }

  if (error.status === 408 || error.status === 429) {
    return 'transient';
  }

  if (error.status && error.status >= 500) {
    return 'transient';
  }

  if (error.status && error.status >= 400) {
    return 'permanent';
  }

  if (error.code === 'PGRST301' || error.code === 'PGRST302') {
    return 'permanent';
  }

  if (
    error.code === 'MEDIA_FILE_MISSING' ||
    error.code === 'MEDIA_URI_MISSING' ||
    error.code === 'MEDIA_TOO_LARGE' ||
    error.code === 'MEDIA_FILE_EMPTY'
  ) {
    return 'permanent';
  }

  if (error.code && error.code.startsWith('PGRST') && error.code !== 'PGRST000') {
    return 'permanent';
  }

  if (error.message && /network|fetch|timeout|abort|dns|offline/i.test(error.message)) {
    return 'transient';
  }

  // Unknown errors stay retryable until MAX_SYNC_ATTEMPTS so captures are not dropped.
  return 'transient';
}

export function normalizeSyncError(
  error: unknown,
  attemptCount = 1,
): NormalizedSyncError {
  if (error && typeof error === 'object') {
    const record = error as Record<string, unknown>;
    const explicitCode = typeof record.code === 'string' && record.code ? record.code : null;
    const rawMessage = typeof record.message === 'string' ? record.message : '';
    const messageCode =
      rawMessage && /^[A-Z][A-Z0-9_]+$/.test(rawMessage) ? rawMessage : null;
    const code = explicitCode ?? messageCode ?? 'SYNC_ERROR';
    const message = rawMessage || code;
    const status = typeof record.status === 'number' ? record.status : undefined;

    return {
      code,
      message,
      kind: classifySyncError({ code, message, status }, attemptCount),
    };
  }

  if (typeof error === 'string' && error) {
    const code = /^[A-Z][A-Z0-9_]+$/.test(error) ? error : 'SYNC_ERROR';
    return {
      code,
      message: error,
      kind: classifySyncError({ code, message: error }, attemptCount),
    };
  }

  return {
    code: 'SYNC_ERROR',
    message: 'UNKNOWN_SYNC_ERROR',
    kind: classifySyncError({ code: 'SYNC_ERROR' }, attemptCount),
  };
}
