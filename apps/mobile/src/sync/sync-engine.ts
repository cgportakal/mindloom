import { getSupabaseClient } from '../lib/supabase';
import {
  listDueCaptures,
  markCaptureFailed,
  markCaptureRetry,
  markCaptureSynced,
  markCaptureSyncing,
} from '../db/capture-queue';
import { removePersistedMediaFile } from '../media/media-files';
import { retryDelayMs } from './backoff';
import { normalizeSyncError } from './errors';
import { syncCapture } from './capture-sync';

export interface SyncResult {
  authRequired: boolean;
  synced: number;
  retried: number;
  failed: number;
  workspaceError: string | null;
  workspaceErrorCode: string | null;
  error: string | null;
  errorCode: string | null;
}

export function emptySyncResult(overrides: Partial<SyncResult> = {}): SyncResult {
  return {
    authRequired: false,
    synced: 0,
    retried: 0,
    failed: 0,
    workspaceError: null,
    workspaceErrorCode: null,
    error: null,
    errorCode: null,
    ...overrides,
  };
}

let activeSync: Promise<SyncResult> | null = null;

async function runSync(): Promise<SyncResult> {
  const result = emptySyncResult();

  try {
    const supabase = getSupabaseClient();
    const {
      data: { session },
      error: sessionError,
    } = await supabase.auth.getSession();

    if (sessionError) {
      const normalized = normalizeSyncError(sessionError);
      return {
        ...result,
        error: normalized.message,
        errorCode: normalized.code,
      };
    }

    const user = session?.user;

    // On a mobile client, getSession is safe: the access token is still verified
    // by Supabase/RLS on every database request. getUser would require a network
    // round trip and would report false auth failures while offline.
    if (!user) {
      return { ...result, authRequired: true };
    }

    const { data: workspaces, error: workspaceError } = await supabase
      .from('workspaces')
      .select('id')
      .eq('owner_id', user.id)
      .order('created_at', { ascending: true })
      .limit(1);

    if (workspaceError) {
      return {
        ...result,
        workspaceError: workspaceError.message || 'WORKSPACE_LOAD_FAILED',
        workspaceErrorCode: workspaceError.code || 'WORKSPACE_LOAD_FAILED',
      };
    }

    if (!workspaces?.[0]) {
      return {
        ...result,
        workspaceError: 'WORKSPACE_NOT_FOUND',
        workspaceErrorCode: 'WORKSPACE_NOT_FOUND',
      };
    }

    const workspaceId = workspaces[0].id;
    const dueCaptures = await listDueCaptures(user.id);

    for (const capture of dueCaptures) {
      let claimed = false;

      try {
        claimed = await markCaptureSyncing(user.id, capture.clientMutationId, workspaceId);
      } catch (claimError) {
        const normalized = normalizeSyncError(claimError, capture.attemptCount + 1);
        result.error = normalized.message;
        result.errorCode = normalized.code;
        if (normalized.kind === 'permanent') {
          result.failed += 1;
        } else {
          result.retried += 1;
        }
        continue;
      }

      if (!claimed) {
        continue;
      }

      try {
        await syncCapture(supabase, workspaceId, user.id, capture);
        await markCaptureSynced(user.id, capture.clientMutationId);
        if (capture.mediaUri) {
          await removePersistedMediaFile(capture.mediaUri);
        }
        result.synced += 1;
      } catch (error) {
        const attemptCount = capture.attemptCount + 1;
        const normalized = normalizeSyncError(error, attemptCount);

        try {
          if (normalized.kind === 'transient') {
            await markCaptureRetry(
              user.id,
              capture.clientMutationId,
              attemptCount,
              Date.now() + retryDelayMs(attemptCount),
              normalized.code,
            );
            result.retried += 1;
          } else {
            await markCaptureFailed(user.id, capture.clientMutationId, normalized.code);
            result.failed += 1;
          }
        } catch (markError) {
          const markNormalized = normalizeSyncError(markError, attemptCount);
          result.error = markNormalized.message;
          result.errorCode = markNormalized.code;
          result.failed += 1;
        }
      }
    }
  } catch (error) {
    const normalized = normalizeSyncError(error);
    return {
      ...result,
      error: normalized.message,
      errorCode: normalized.code,
    };
  }

  return result;
}

export function syncPendingCaptures(): Promise<SyncResult> {
  if (!activeSync) {
    activeSync = runSync().finally(() => {
      activeSync = null;
    });
  }

  return activeSync;
}
