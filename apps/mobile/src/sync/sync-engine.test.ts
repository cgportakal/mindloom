import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { QueuedCapture } from '../db/capture-queue';

const h = vi.hoisted(() => {
  const state = {
    activeUserId: 'user-b' as string | null,
    captures: [] as QueuedCapture[],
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
  const markCaptureRetry = vi.fn(async () => undefined);
  const markCaptureFailed = vi.fn(async () => undefined);
  const syncCapture = vi.fn(async () => undefined);
  const getSupabaseClient = vi.fn(() => ({
    auth: {
      getSession: vi.fn(async () => ({
        data: {
          session: state.activeUserId
            ? { user: { id: state.activeUserId } }
            : null,
        },
      })),
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          order: vi.fn(() => ({
            limit: vi.fn(async () => ({ data: [{ id: 'ws-1' }], error: null })),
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

import { syncPendingCaptures } from './sync-engine';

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
    h.state.captures = [createCapture()];
    h.listDueCaptures.mockClear();
    h.markCaptureSyncing.mockClear();
    h.markCaptureSynced.mockClear();
    h.markCaptureRetry.mockClear();
    h.markCaptureFailed.mockClear();
    h.syncCapture.mockClear();
  });

  it('does not sync user A pending capture when user B is signed in', async () => {
    const result = await syncPendingCaptures();

    expect(result).toEqual({ authRequired: false, synced: 0, retried: 0, failed: 0 });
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
    expect(result).toEqual({ authRequired: false, synced: 1, retried: 0, failed: 0 });
    expect(h.state.captures[0]?.status).toBe('synced');
  });

  it('returns authRequired without a session and does not touch queue rows', async () => {
    h.state.activeUserId = null;

    const result = await syncPendingCaptures();

    expect(result).toEqual({ authRequired: true, synced: 0, retried: 0, failed: 0 });
    expect(h.listDueCaptures).not.toHaveBeenCalled();
    expect(h.syncCapture).not.toHaveBeenCalled();
  });
});
