import { useCallback, useEffect, useState } from 'react';
import { useNetworkState } from 'expo-network';
import {
  clearSyncedCaptures,
  getQueueSummary,
  hasDueCaptures,
  listRecentCaptures,
  removeCapture as removeCaptureRow,
  retryCapture as retryCaptureRow,
  type QueuedCapture,
  type QueueSummary,
} from '../db/capture-queue';
import { syncPendingCaptures, type SyncResult } from '../sync/sync-engine';

const RETRY_POLL_MS = 30_000;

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

  const refresh = useCallback(async () => {
    if (!sessionUserId) {
      setSummary(emptySummary);
      setRecent([]);
      return;
    }

    const [nextSummary, nextRecent] = await Promise.all([
      getQueueSummary(sessionUserId),
      listRecentCaptures(sessionUserId, 5),
    ]);
    setSummary(nextSummary);
    setRecent(nextRecent);
  }, [sessionUserId]);

  const syncNow = useCallback(async (): Promise<SyncResult> => {
    if (!sessionUserId) {
      return { authRequired: true, synced: 0, retried: 0, failed: 0 };
    }

    setSyncing(true);
    try {
      const result = await syncPendingCaptures();
      setLastResult(result);
      await refresh();
      return result;
    } finally {
      setSyncing(false);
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

      await removeCaptureRow(sessionUserId, clientMutationId);
      await refresh();
    },
    [refresh, sessionUserId],
  );

  const clearSynced = useCallback(async () => {
    if (!sessionUserId) {
      return;
    }

    await clearSyncedCaptures(sessionUserId);
    await refresh();
  }, [refresh, sessionUserId]);

  useEffect(() => {
    void refresh();

    if (!isOnline || !sessionUserId) {
      return;
    }

    let cancelled = false;
    let ticking = false;

    const tick = async () => {
      if (cancelled || ticking) {
        return;
      }

      ticking = true;
      try {
        if (await hasDueCaptures(sessionUserId)) {
          await syncNow();
        }
      } finally {
        ticking = false;
      }
    };

    void tick();
    const interval = setInterval(() => {
      void tick();
    }, RETRY_POLL_MS);

    return () => {
      cancelled = true;
      clearInterval(interval);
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
