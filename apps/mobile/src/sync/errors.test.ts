import { describe, expect, it } from 'vitest';
import { MAX_SYNC_ATTEMPTS } from './backoff';
import { classifySyncError, normalizeSyncError } from './errors';

describe('classifySyncError', () => {
  it('treats timeouts and rate limits as transient', () => {
    expect(classifySyncError({ status: 408 })).toBe('transient');
    expect(classifySyncError({ status: 429 })).toBe('transient');
  });

  it('treats server failures as transient', () => {
    expect(classifySyncError({ status: 500 })).toBe('transient');
    expect(classifySyncError({ status: 503 })).toBe('transient');
  });

  it('treats client failures as permanent', () => {
    expect(classifySyncError({ status: 400 })).toBe('permanent');
    expect(classifySyncError({ status: 401 })).toBe('permanent');
    expect(classifySyncError({ status: 403 })).toBe('permanent');
    expect(classifySyncError({ status: 404 })).toBe('permanent');
  });

  it('treats auth and schema PostgREST errors as permanent', () => {
    expect(classifySyncError({ code: 'PGRST301' })).toBe('permanent');
    expect(classifySyncError({ code: 'PGRST302' })).toBe('permanent');
    expect(classifySyncError({ code: 'PGRST204' })).toBe('permanent');
  });

  it('treats missing local media as permanent', () => {
    expect(classifySyncError({ code: 'MEDIA_FILE_MISSING' })).toBe('permanent');
    expect(classifySyncError({ code: 'MEDIA_URI_MISSING' })).toBe('permanent');
  });

  it('treats network level failures as transient', () => {
    expect(classifySyncError({ message: 'Network request failed' })).toBe('transient');
    expect(classifySyncError({ message: 'fetch failed' })).toBe('transient');
    expect(classifySyncError({ message: 'timeout while connecting' })).toBe('transient');
    expect(classifySyncError({ message: 'offline' })).toBe('transient');
  });

  it('keeps unknown errors retryable until the max attempt limit', () => {
    expect(classifySyncError({})).toBe('transient');
    expect(classifySyncError({ code: 'PGRST000' })).toBe('transient');
    expect(classifySyncError({ message: 'unexpected shape' })).toBe('transient');
    expect(classifySyncError({}, MAX_SYNC_ATTEMPTS - 1)).toBe('transient');
    expect(classifySyncError({}, MAX_SYNC_ATTEMPTS)).toBe('permanent');
    expect(classifySyncError({ status: 503 }, MAX_SYNC_ATTEMPTS)).toBe('permanent');
    expect(classifySyncError({ code: 'PGRST000' }, MAX_SYNC_ATTEMPTS)).toBe('permanent');
  });
});

describe('normalizeSyncError', () => {
  it('extracts error codes from PostgREST and error messages', () => {
    expect(normalizeSyncError({ code: 'PGRST204', message: 'bad column' })).toEqual({
      code: 'PGRST204',
      message: 'bad column',
      kind: 'permanent',
    });
    expect(normalizeSyncError(new Error('MEDIA_URI_MISSING'))).toEqual({
      code: 'MEDIA_URI_MISSING',
      message: 'MEDIA_URI_MISSING',
      kind: 'permanent',
    });
  });

  it('falls back to a retryable unknown error code', () => {
    expect(normalizeSyncError(new Error('unexpected shape'))).toEqual({
      code: 'SYNC_ERROR',
      message: 'unexpected shape',
      kind: 'transient',
    });
    expect(normalizeSyncError(undefined)).toEqual({
      code: 'SYNC_ERROR',
      message: 'UNKNOWN_SYNC_ERROR',
      kind: 'transient',
    });
  });

  it('escalates repeated transient errors to permanent at the limit', () => {
    expect(normalizeSyncError({ status: 503 }, MAX_SYNC_ATTEMPTS - 1).kind).toBe('transient');
    expect(normalizeSyncError({ status: 503 }, MAX_SYNC_ATTEMPTS).kind).toBe('permanent');
  });
});
