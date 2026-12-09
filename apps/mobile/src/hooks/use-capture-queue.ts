import { useCallback, useEffect, useState } from 'react';
import { useNetworkState } from 'expo-network';
import {
  getQueueSummary,
  listRecentCaptures,
  type QueuedCapture,
  type QueueSummary,
} from '../db/capture-queue';
import { syncPendingCaptures, type SyncResult } from '../sync/sync-engine';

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

  useEffect(() => {
    void refresh();
    if (isOnline && sessionUserId) {
      void syncNow();
    }
  }, [isOnline, refresh, sessionUserId, syncNow]);

  return {
    summary,
    recent,
    syncing,
    lastResult,
    isOnline,
    syncNow,
    refresh,
  };
}
