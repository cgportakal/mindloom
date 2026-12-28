import { useCallback, useEffect, useRef, useState } from 'react';
import { useNetworkState } from 'expo-network';
import {
  getNextCaptureRetryAt,
  getQueueSummary,
  hasDueCaptures,
  listRecentCaptures,
  retryCapture as retryCaptureRow,
  type QueuedCapture,
  type QueueSummary,
} from '../db/capture-queue';
import {
  cleanupOrphanCaptureMedia,
  clearSyncedCapturesWithMedia,
  discardCaptureWithMedia,
} from '../media/capture-media-cleanup';
import { nextSyncPollDelayMs, SYNC_IDLE_POLL_MS } from '../sync/backoff';
import {
  emptySyncResult,
  syncPendingCaptures,
  type SyncResult,
} from '../sync/sync-engine';

const emptySummary: QueueSummary = {
  pending: 0,
  syncing: 0,
  synced: 0,
  retryWait: 0,
  failed: 0,
};

export function useCaptureQueue(sessionUserId?: string) {
  const [summary, setSummary] = useState<QueueSummary>(emptySummary);
  const [recent, setRecent] = useState<QueuedCapture[]>([]);
  const [syncing, setSyncing] = useState(false);
  const [lastResult, setLastResult] = useState<SyncResult | null>(null);
  const networkState = useNetworkState();
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refresh = useCallback(async () => {
    if (!mountedRef.current) {
      return;
    }

    if (!sessionUserId) {
      setSummary(emptySummary);
      setRecent([]);
      return;
    }

    const [nextSummary, nextRecent] = await Promise.all([
      getQueueSummary(sessionUserId),
      listRecentCaptures(sessionUserId, 5),
    ]);

    if (!mountedRef.current) {
      return;
    }

    setSummary(nextSummary);
    setRecent(nextRecent);
  }, [sessionUserId]);

  const syncNow = useCallback(async (): Promise<SyncResult> => {
    if (!sessionUserId) {
      return emptySyncResult({ authRequired: true });
    }

    if (mountedRef.current) {
      setSyncing(true);
    }

    try {
      const result = await syncPendingCaptures();
      if (mountedRef.current) {
        setLastResult(result);
      }
      await refresh();
      return result;
    } finally {
      if (mountedRef.current) {
        setSyncing(false);
      }
    }
  }, [refresh, sessionUserId]);

  const isOnline =
    networkState.isConnected !== false && networkState.isInternetReachable !== false;

  const retry = useCallback(
    async (clientMutationId: string) => {
      if (!sessionUserId) {
        return;
      }

      const changed = await retryCaptureRow(sessionUserId, clientMutationId);
      await refresh();

      if (changed && isOnline) {
        await syncNow();
      }
    },
    [isOnline, refresh, sessionUserId, syncNow],
  );

  const remove = useCallback(
    async (clientMutationId: string) => {
      if (!sessionUserId) {
        return;
      }

      await discardCaptureWithMedia(sessionUserId, clientMutationId);
      await refresh();
    },
    [refresh, sessionUserId],
  );

  const clearSynced = useCallback(async () => {
    if (!sessionUserId) {
      return;
    }

    await clearSyncedCapturesWithMedia(sessionUserId);
    await refresh();
  }, [refresh, sessionUserId]);

  useEffect(() => {
    if (!sessionUserId) {
      return;
    }
    void cleanupOrphanCaptureMedia().catch(() => undefined);
  }, [sessionUserId]);

  useEffect(() => {
    void refresh().catch(() => undefined);

    if (!isOnline || !sessionUserId) {
      return;
    }

    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let running = false;

    function schedule(delayMs: number) {
      if (cancelled) {
        return;
      }
      if (timer !== null) {
        clearTimeout(timer);
      }
      timer = setTimeout(() => {
        timer = null;
        void run().catch(() => {
          schedule(SYNC_IDLE_POLL_MS);
        });
      }, Math.max(0, delayMs));
    }

    async function run(): Promise<void> {
      if (cancelled || running || !sessionUserId) {
        return;
      }

      running = true;
      try {
        const due = await hasDueCaptures(sessionUserId);
        if (cancelled) {
          return;
        }

        if (due) {
          const result = await syncNow();
          if (cancelled) {
            return;
          }
          if (
            result.workspaceError ||
            result.workspaceErrorCode ||
            result.error ||
            result.errorCode
          ) {
            schedule(nextSyncPollDelayMs(null));
            return;
          }
        }

        const nextRetryAt = await getNextCaptureRetryAt(sessionUserId);
        if (cancelled) {
          return;
        }
        schedule(nextSyncPollDelayMs(nextRetryAt));
      } finally {
        running = false;
      }
    }

    void run().catch(() => {
      schedule(SYNC_IDLE_POLL_MS);
    });

    return () => {
      cancelled = true;
      if (timer !== null) {
        clearTimeout(timer);
      }
    };
  }, [isOnline, refresh, sessionUserId, syncNow]);

  return {
    summary,
    recent,
    syncing,
    lastResult,
    isOnline,
    syncNow,
    refresh,
    retry,
    remove,
    clearSynced,
  };
}
