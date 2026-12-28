import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { QueuedCapture } from '../db/capture-queue';

interface WorkspaceResult {
  data: Array<{ id: string }> | null;
  error: { code?: string; message?: string; status?: number } | null;
}

const h = vi.hoisted(() => {
  interface HoistedState {
    activeUserId: string | null;
    sessionError: { code?: string; message?: string } | null;
    captures: QueuedCapture[];
    workspacesResult: WorkspaceResult;
  }

  const state: HoistedState = {
    activeUserId: 'user-b',
    sessionError: null,
    captures: [],
    workspacesResult: { data: [{ id: 'ws-1' }], error: null },
  };

  const listDueCaptures = vi.fn(async (userId: string) =>
    state.captures.filter(
      (capture) =>
        capture.userId === userId &&
        (capture.status === 'pending' || capture.status === 'retry_wait'),
    ),
  );
  const markCaptureSyncing = vi.fn(async (userId: string, clientMutationId: string) => {
    const capture = state.captures.find(
      (item) => item.clientMutationId === clientMutationId && item.userId === userId,
    );
    if (!capture || (capture.status !== 'pending' && capture.status !== 'retry_wait')) {
      return false;
    }
    capture.status = 'syncing';
    return true;
  });
  const markCaptureSynced = vi.fn(async (userId: string, clientMutationId: string) => {
    const capture = state.captures.find(
      (item) => item.clientMutationId === clientMutationId && item.userId === userId,
    );
    if (capture) {
      capture.status = 'synced';
    }
  });
  const markCaptureRetry = vi.fn(
    async (
      userId: string,
      clientMutationId: string,
      attemptCount: number,
      nextRetryAt: number,
      errorCode: string,
    ) => {
      const capture = state.captures.find(
        (item) => item.clientMutationId === clientMutationId && item.userId === userId,
      );
      if (capture) {
        capture.status = 'retry_wait';
        capture.attemptCount = attemptCount;
        capture.nextRetryAt = nextRetryAt;
        capture.lastErrorCode = errorCode;
      }
    },
  );
  const markCaptureFailed = vi.fn(
    async (userId: string, clientMutationId: string, errorCode: string) => {
      const capture = state.captures.find(
        (item) => item.clientMutationId === clientMutationId && item.userId === userId,
      );
      if (capture) {
        capture.status = 'failed';
        capture.lastErrorCode = errorCode;
      }
    },
  );
  const syncCapture = vi.fn(async () => undefined);
  const removePersistedMediaFile = vi.fn(async () => true);
  const getSupabaseClient = vi.fn(() => ({
    auth: {
      getSession: vi.fn(async () => ({
        data: {
          session: state.activeUserId ? { user: { id: state.activeUserId } } : null,
        },
        error: state.sessionError,
      })),
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          order: vi.fn(() => ({
            limit: vi.fn(async () => state.workspacesResult),
          })),
        })),
      })),
    })),
  }));

  return {
    state,
    listDueCaptures,
    markCaptureSyncing,
    markCaptureSynced,
    markCaptureRetry,
    markCaptureFailed,
    syncCapture,
    removePersistedMediaFile,
    getSupabaseClient,
  };
});

vi.mock('../lib/supabase', () => ({ getSupabaseClient: h.getSupabaseClient }));
vi.mock('../db/capture-queue', () => ({
  listDueCaptures: h.listDueCaptures,
  markCaptureSyncing: h.markCaptureSyncing,
  markCaptureSynced: h.markCaptureSynced,
  markCaptureRetry: h.markCaptureRetry,
  markCaptureFailed: h.markCaptureFailed,
}));
vi.mock('./capture-sync', () => ({ syncCapture: h.syncCapture }));
vi.mock('../media/media-files', () => ({
  removePersistedMediaFile: h.removePersistedMediaFile,
}));

import { emptySyncResult, syncPendingCaptures } from './sync-engine';

function createCapture(overrides: Partial<QueuedCapture> = {}): QueuedCapture {
  return {
    clientMutationId: 'cap-a',
    userId: 'user-a',
    workspaceId: null,
    text: 'A kullanıcısının bekleyen kaydı',
    locale: 'tr',
    captureSource: 'mobile_quick',
    capturedAt: '2026-12-28T10:00:00.000Z',
    captureKind: 'text',
    mediaUri: null,
    mediaMimeType: null,
    mediaSizeBytes: null,
    mediaFileName: null,
    mediaDurationMs: null,
    mediaWidth: null,
    mediaHeight: null,
    status: 'pending',
    attemptCount: 0,
    nextRetryAt: 0,
    lastErrorCode: null,
    createdAt: 1,
    updatedAt: 1,
    syncedAt: null,
    ...overrides,
  };
}

describe('syncPendingCaptures account isolation', () => {
  beforeEach(() => {
    h.state.activeUserId = 'user-b';
    h.state.sessionError = null;
    h.state.workspacesResult = { data: [{ id: 'ws-1' }], error: null };
    h.state.captures = [createCapture()];
    h.listDueCaptures.mockClear();
    h.markCaptureSyncing.mockClear();
    h.markCaptureSynced.mockClear();
    h.markCaptureRetry.mockClear();
    h.markCaptureFailed.mockClear();
    h.removePersistedMediaFile.mockClear();
    h.syncCapture.mockReset();
    h.syncCapture.mockImplementation(async () => undefined);
  });

  it('does not sync user A pending capture when user B is signed in', async () => {
    const result = await syncPendingCaptures();

    expect(result).toEqual(emptySyncResult());
    expect(h.listDueCaptures).toHaveBeenCalledWith('user-b');
    expect(h.syncCapture).not.toHaveBeenCalled();
    expect(h.state.captures[0]?.status).toBe('pending');
  });

  it('syncs only the active user own capture', async () => {
    h.state.activeUserId = 'user-a';

    const result = await syncPendingCaptures();

    expect(h.listDueCaptures).toHaveBeenCalledWith('user-a');
    expect(h.markCaptureSyncing).toHaveBeenCalledWith('user-a', 'cap-a', 'ws-1');
    expect(h.syncCapture).toHaveBeenCalledTimes(1);
    expect(h.markCaptureSynced).toHaveBeenCalledWith('user-a', 'cap-a');
    expect(result).toEqual(emptySyncResult({ synced: 1 }));
    expect(h.state.captures[0]?.status).toBe('synced');
  });

  it('deletes managed local media only after the capture is marked synced', async () => {
    h.state.activeUserId = 'user-a';
    h.state.captures = [
      createCapture({
        clientMutationId: 'cap-media',
        captureKind: 'image',
        mediaUri: 'file:///docs/mindloom-media/image-1.jpg',
      }),
    ];
    const order: string[] = [];
    h.markCaptureSynced.mockImplementationOnce(async () => {
      order.push('synced');
    });
    h.removePersistedMediaFile.mockImplementationOnce(async () => {
      order.push('media');
      return true;
    });

    const result = await syncPendingCaptures();

    expect(result.synced).toBe(1);
    expect(h.removePersistedMediaFile).toHaveBeenCalledWith(
      'file:///docs/mindloom-media/image-1.jpg',
    );
    expect(order).toEqual(['synced', 'media']);
  });

  it('does not delete local media when upload fails and capture stays retryable', async () => {
    h.state.activeUserId = 'user-a';
    h.state.captures = [
      createCapture({
        clientMutationId: 'cap-media',
        captureKind: 'video',
        mediaUri: 'file:///docs/mindloom-media/video-1.mp4',
      }),
    ];
    h.syncCapture.mockRejectedValueOnce({ status: 503 });

    const result = await syncPendingCaptures();

    expect(result.retried).toBe(1);
    expect(h.removePersistedMediaFile).not.toHaveBeenCalled();
  });

  it('returns authRequired without a session and does not touch queue rows', async () => {
    h.state.activeUserId = null;

    const result = await syncPendingCaptures();

    expect(result).toEqual(emptySyncResult({ authRequired: true }));
    expect(h.listDueCaptures).not.toHaveBeenCalled();
    expect(h.syncCapture).not.toHaveBeenCalled();
  });
});

describe('syncPendingCaptures error visibility', () => {
  beforeEach(() => {
    h.state.activeUserId = 'user-a';
    h.state.sessionError = null;
    h.state.workspacesResult = { data: [{ id: 'ws-1' }], error: null };
    h.state.captures = [createCapture()];
    h.listDueCaptures.mockReset();
    h.listDueCaptures.mockImplementation(async (userId: string) =>
      h.state.captures.filter(
        (capture) =>
          capture.userId === userId &&
          (capture.status === 'pending' || capture.status === 'retry_wait'),
      ),
    );
    h.markCaptureSyncing.mockReset();
    h.markCaptureSyncing.mockImplementation(
      async (userId: string, clientMutationId: string) => {
        const capture = h.state.captures.find(
          (item) => item.clientMutationId === clientMutationId && item.userId === userId,
        );
        if (!capture || (capture.status !== 'pending' && capture.status !== 'retry_wait')) {
          return false;
        }
        capture.status = 'syncing';
        return true;
      },
    );
    h.markCaptureSynced.mockClear();
    h.markCaptureRetry.mockClear();
    h.markCaptureFailed.mockClear();
    h.syncCapture.mockReset();
    h.syncCapture.mockImplementation(async () => undefined);
  });

  it('returns workspace query errors instead of silently succeeding', async () => {
    h.state.workspacesResult = {
      data: null,
      error: { code: 'PGRST301', message: 'JWT expired', status: 401 },
    };

    const result = await syncPendingCaptures();

    expect(result.workspaceError).toBe('JWT expired');
    expect(result.workspaceErrorCode).toBe('PGRST301');
    expect(result.synced).toBe(0);
    expect(h.listDueCaptures).not.toHaveBeenCalled();
  });

  it('reports a missing workspace explicitly', async () => {
    h.state.workspacesResult = { data: [], error: null };

    const result = await syncPendingCaptures();

    expect(result.workspaceError).toBe('WORKSPACE_NOT_FOUND');
    expect(result.workspaceErrorCode).toBe('WORKSPACE_NOT_FOUND');
    expect(h.syncCapture).not.toHaveBeenCalled();
  });

  it('returns listDueCaptures failures without rejecting', async () => {
    h.listDueCaptures.mockRejectedValueOnce(new Error('QUEUE_READ_FAILED'));

    const result = await syncPendingCaptures();

    expect(result.error).toBe('QUEUE_READ_FAILED');
    expect(result.errorCode).toBe('QUEUE_READ_FAILED');
    expect(result.synced).toBe(0);
  });

  it('isolates claim failures and continues with remaining captures', async () => {
    h.state.captures = [
      createCapture({ clientMutationId: 'cap-a' }),
      createCapture({ clientMutationId: 'cap-b' }),
    ];
    h.markCaptureSyncing.mockRejectedValueOnce(new Error('QUEUE_CLAIM_FAILED'));

    const result = await syncPendingCaptures();

    expect(result.error).toBe('QUEUE_CLAIM_FAILED');
    expect(result.errorCode).toBe('QUEUE_CLAIM_FAILED');
    expect(result.retried).toBe(1);
    expect(result.synced).toBe(1);
    expect(h.syncCapture).toHaveBeenCalledTimes(1);
    expect(h.state.captures[0]?.status).toBe('pending');
    expect(h.state.captures[1]?.status).toBe('synced');
  });

  it('isolates per-capture failures and keeps syncing the rest', async () => {
    h.state.captures = [
      createCapture({ clientMutationId: 'cap-a' }),
      createCapture({ clientMutationId: 'cap-b' }),
    ];
    h.syncCapture.mockRejectedValueOnce({ status: 503, code: 'PGRST000' });

    const result = await syncPendingCaptures();

    expect(result.synced).toBe(1);
    expect(result.retried).toBe(1);
    expect(result.failed).toBe(0);
    expect(result.error).toBeNull();
    expect(h.markCaptureRetry).toHaveBeenCalledWith(
      'user-a',
      'cap-a',
      1,
      expect.any(Number),
      'PGRST000',
    );
    expect(h.markCaptureSynced).toHaveBeenCalledWith('user-a', 'cap-b');
    expect(h.state.captures[0]?.status).toBe('retry_wait');
    expect(h.state.captures[1]?.status).toBe('synced');
  });

  it('moves a capture to failed after the maximum attempt limit', async () => {
    h.state.captures = [createCapture({ attemptCount: 9 })];
    h.syncCapture.mockRejectedValueOnce({ status: 503 });

    const result = await syncPendingCaptures();

    expect(result.synced).toBe(0);
    expect(result.retried).toBe(0);
    expect(result.failed).toBe(1);
    expect(h.markCaptureFailed).toHaveBeenCalledWith('user-a', 'cap-a', 'SYNC_ERROR');
    expect(h.markCaptureRetry).not.toHaveBeenCalled();
    expect(h.state.captures[0]?.status).toBe('failed');
  });

  it('surfaces session errors instead of throwing', async () => {
    h.state.sessionError = { message: 'Session refresh failed' };

    const result = await syncPendingCaptures();

    expect(result.error).toBe('Session refresh failed');
    expect(result.errorCode).toBe('SYNC_ERROR');
    expect(h.listDueCaptures).not.toHaveBeenCalled();
  });
});
