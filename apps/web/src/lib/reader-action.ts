export type ReaderActionErrorCode =
  | 'INVALID_URL'
  | 'BLOCKED_HOST'
  | 'FETCH_FAILED'
  | 'TOO_LARGE'
  | 'NOT_HTML'
  | 'EXTRACT_FAILED'
  | 'UNAUTHENTICATED'
  | 'WORKSPACE_NOT_FOUND'
  | 'INSERT_FAILED';

export type ReaderActionState =
  | { status: 'idle' }
  | { status: 'error'; code: ReaderActionErrorCode };

export function clampProgress(value: unknown): number | null {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return null;
  }

  return Math.min(100, Math.max(0, Math.round(value * 100) / 100));
}
