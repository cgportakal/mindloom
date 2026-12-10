import { describe, expect, it } from 'vitest';
import { classifySyncError } from './errors';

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

  it('keeps unknown errors retryable so captures are not dropped', () => {
    expect(classifySyncError({})).toBe('transient');
    expect(classifySyncError({ code: 'PGRST000' })).toBe('transient');
    expect(classifySyncError({ message: 'unexpected shape' })).toBe('transient');
  });
});
