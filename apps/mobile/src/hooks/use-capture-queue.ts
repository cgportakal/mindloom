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
    const [nextSummary, nextRecent] = await Promise.all([
      getQueueSummary(),
      listRecentCaptures(5),
    ]);
    setSummary(nextSummary);
    setRecent(nextRecent);
  }, []);

  const syncNow = useCallback(async (): Promise<SyncResult> => {
    setSyncing(true);
    try {
      const result = await syncPendingCaptures();
      setLastResult(result);
      await refresh();
      return result;
    } finally {
      setSyncing(false);
    }
  }, [refresh]);

  const isOnline =
    networkState.isConnected !== false && networkState.isInternetReachable !== false;

  const retry = useCallback(
    async (clientMutationId: string) => {
      const changed = await retryCaptureRow(clientMutationId);
      await refresh();

      if (changed && isOnline) {
        await syncNow();
      }
    },
    [isOnline, refresh, syncNow],
  );

  const remove = useCallback(
    async (clientMutationId: string) => {
      await removeCaptureRow(clientMutationId);
      await refresh();
    },
    [refresh],
  );

  const clearSynced = useCallback(async () => {
    await clearSyncedCaptures();
    await refresh();
  }, [refresh]);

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
        if (await hasDueCaptures()) {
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
