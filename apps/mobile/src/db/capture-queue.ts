import * as SQLite from 'expo-sqlite';
import type { CaptureSource, Locale } from '@mindloom/shared';

export type QueueStatus = 'pending' | 'syncing' | 'synced' | 'retry_wait' | 'failed' | 'orphaned';
export type CaptureKind = 'text' | 'voice' | 'image' | 'video' | 'document';

export interface QueuedCapture {
  clientMutationId: string;
  userId: string | null;
  workspaceId: string | null;
  text: string;
  locale: Locale;
  captureSource: CaptureSource;
  capturedAt: string | null;
  captureKind: CaptureKind;
  mediaUri: string | null;
  mediaMimeType: string | null;
  mediaSizeBytes: number | null;
  mediaFileName: string | null;
  mediaDurationMs: number | null;
  mediaWidth: number | null;
  mediaHeight: number | null;
  status: QueueStatus;
  attemptCount: number;
  nextRetryAt: number;
  lastErrorCode: string | null;
  createdAt: number;
  updatedAt: number;
  syncedAt: number | null;
}

export interface EnqueueCaptureInput {
  clientMutationId: string;
  userId: string;
  workspaceId?: string | null;
  text: string;
  locale: Locale;
  captureSource: CaptureSource;
  capturedAt?: string;
  captureKind?: CaptureKind;
  mediaUri?: string;
  mediaMimeType?: string;
  mediaSizeBytes?: number;
  mediaFileName?: string;
  mediaDurationMs?: number;
  mediaWidth?: number;
  mediaHeight?: number;
}

export interface QueueSummary {
  pending: number;
  syncing: number;
  synced: number;
  retryWait: number;
  failed: number;
}

interface CaptureQueueRow {
  client_mutation_id: string;
  user_id: string | null;
  workspace_id: string | null;
  text: string;
  locale: Locale;
  capture_source: CaptureSource;
  captured_at: string | null;
  capture_kind: CaptureKind;
  media_uri: string | null;
  media_mime_type: string | null;
  media_size_bytes: number | null;
  media_file_name: string | null;
  media_duration_ms: number | null;
  media_width: number | null;
  media_height: number | null;
  status: QueueStatus;
  attempt_count: number;
  next_retry_at: number;
  last_error_code: string | null;
  created_at: number;
  updated_at: number;
  synced_at: number | null;
}

interface CountRow {
  status: QueueStatus;
  count: number;
}

const DATABASE_NAME = 'mindloom.db';
const DATABASE_VERSION = 4;
let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

function mapRow(row: CaptureQueueRow): QueuedCapture {
  return {
    clientMutationId: row.client_mutation_id,
    userId: row.user_id,
    workspaceId: row.workspace_id,
    text: row.text,
    locale: row.locale,
    captureSource: row.capture_source,
    capturedAt: row.captured_at,
    captureKind: row.capture_kind,
    mediaUri: row.media_uri,
    mediaMimeType: row.media_mime_type,
    mediaSizeBytes: row.media_size_bytes,
    mediaFileName: row.media_file_name,
    mediaDurationMs: row.media_duration_ms,
    mediaWidth: row.media_width,
    mediaHeight: row.media_height,
    status: row.status,
    attemptCount: row.attempt_count,
    nextRetryAt: row.next_retry_at,
    lastErrorCode: row.last_error_code,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    syncedAt: row.synced_at,
  };
}

const CAPTURE_QUEUE_COLUMN_MIGRATIONS: Array<[string, string]> = [
  ['capture_kind', "capture_kind TEXT NOT NULL DEFAULT 'text'"],
  ['media_uri', 'media_uri TEXT'],
  ['media_mime_type', 'media_mime_type TEXT'],
  ['media_size_bytes', 'media_size_bytes INTEGER'],
  ['media_duration_ms', 'media_duration_ms INTEGER'],
  ['media_width', 'media_width INTEGER'],
  ['media_height', 'media_height INTEGER'],
  ['media_file_name', 'media_file_name TEXT'],
  ['user_id', 'user_id TEXT'],
  ['workspace_id', 'workspace_id TEXT'],
];

async function openQueueDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const versionRow = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = versionRow?.user_version ?? 0;

  await db.withExclusiveTransactionAsync(async (txn) => {
    if (currentVersion < 1) {
      await txn.execAsync(`
        CREATE TABLE IF NOT EXISTS capture_queue (
          client_mutation_id TEXT PRIMARY KEY NOT NULL,
          user_id TEXT,
          workspace_id TEXT,
          text TEXT NOT NULL,
          locale TEXT NOT NULL,
          capture_source TEXT NOT NULL,
          captured_at TEXT,
          capture_kind TEXT NOT NULL DEFAULT 'text',
          media_uri TEXT,
          media_mime_type TEXT,
          media_size_bytes INTEGER,
          media_duration_ms INTEGER,
          media_width INTEGER,
          media_height INTEGER,
          media_file_name TEXT,
          status TEXT NOT NULL default 'pending',
          attempt_count INTEGER NOT NULL default 0,
          next_retry_at INTEGER NOT NULL default 0,
          last_error_code TEXT,
          created_at INTEGER NOT NULL,
          updated_at INTEGER NOT NULL,
          synced_at INTEGER
        );
        CREATE INDEX IF NOT EXISTS capture_queue_status_retry_idx
          ON capture_queue (status, next_retry_at, created_at);
      `);
    }

    const tableColumns = await txn.getAllAsync<{ name: string }>(
      'PRAGMA table_info(capture_queue)',
    );
    const existingColumns = new Set(tableColumns.map((column) => column.name));

    if (existingColumns.size > 0) {
      for (const [columnName, columnDefinition] of CAPTURE_QUEUE_COLUMN_MIGRATIONS) {
        if (!existingColumns.has(columnName)) {
          await txn.execAsync(
            `ALTER TABLE capture_queue ADD COLUMN ${columnDefinition};`,
          );
        }
      }
    }

    await txn.execAsync(`PRAGMA user_version = ${DATABASE_VERSION};`);
  });

  const now = Date.now();
  await db.runAsync(
    `UPDATE capture_queue
     SET status = 'retry_wait', next_retry_at = 0, updated_at = ?
     WHERE status = 'syncing'`,
    now,
  );
  await db.runAsync(
    `UPDATE capture_queue
     SET status = 'orphaned', updated_at = ?
     WHERE user_id IS NULL AND status != 'orphaned'`,
    now,
  );

  return db;
}

export function getQueueDatabase(): Promise<SQLite.SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = openQueueDatabase().catch((error: unknown) => {
      databasePromise = null;
      throw error;
    });
  }
  return databasePromise;
}

export async function enqueueCapture(input: EnqueueCaptureInput): Promise<QueuedCapture> {
  const userId = input.userId.trim();
  if (!userId) {
    throw new Error('QUEUE_USER_REQUIRED');
  }

  const db = await getQueueDatabase();
  const now = Date.now();

  await db.runAsync(
    `INSERT OR IGNORE INTO capture_queue (
      client_mutation_id, user_id, workspace_id, text, locale, capture_source, captured_at,
      capture_kind, media_uri, media_mime_type, media_size_bytes, media_file_name,
      media_duration_ms, media_width, media_height,
      status, attempt_count, next_retry_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', 0, 0, ?, ?)`,
    [
      input.clientMutationId,
      userId,
      input.workspaceId ?? null,
      input.text,
      input.locale,
      input.captureSource,
      input.capturedAt ?? new Date(now).toISOString(),
      input.captureKind ?? 'text',
      input.mediaUri ?? null,
      input.mediaMimeType ?? null,
      input.mediaSizeBytes ?? null,
      input.mediaFileName ?? null,
      input.mediaDurationMs ?? null,
      input.mediaWidth ?? null,
      input.mediaHeight ?? null,
      now,
      now,
    ],
  );

  const row = await db.getFirstAsync<CaptureQueueRow>(
    'SELECT * FROM capture_queue WHERE client_mutation_id = ? AND user_id = ?',
    input.clientMutationId,
    userId,
  );

  if (!row) {
    throw new Error('QUEUE_INSERT_FAILED');
  }

  return mapRow(row);
}

export async function getNextCaptureRetryAt(
  userId: string,
): Promise<number | null> {
  const db = await getQueueDatabase();
  const row = await db.getFirstAsync<{ next_retry_at: number | null }>(
    `SELECT MIN(next_retry_at) as next_retry_at FROM capture_queue
     WHERE user_id = ?
       AND status IN ('pending', 'retry_wait')`,
    userId,
  );

  return row?.next_retry_at ?? null;
}

export async function hasDueCaptures(userId: string, now = Date.now()): Promise<boolean> {
  const db = await getQueueDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM capture_queue
     WHERE user_id = ?
       AND status IN ('pending', 'retry_wait')
       AND next_retry_at <= ?`,
    userId,
    now,
  );

  return (row?.count ?? 0) > 0;
}

export async function listDueCaptures(userId: string, now = Date.now()): Promise<QueuedCapture[]> {
  const db = await getQueueDatabase();
  const rows = await db.getAllAsync<CaptureQueueRow>(
    `SELECT * FROM capture_queue
     WHERE user_id = ?
       AND status IN ('pending', 'retry_wait')
       AND next_retry_at <= ?
     ORDER BY created_at ASC
     LIMIT 20`,
    userId,
    now,
  );

  return rows.map(mapRow);
}

export async function markCaptureSyncing(
  userId: string,
  clientMutationId: string,
  workspaceId?: string | null,
): Promise<boolean> {
  const db = await getQueueDatabase();
  const result = await db.runAsync(
    `UPDATE capture_queue
     SET status = 'syncing', updated_at = ?, workspace_id = COALESCE(workspace_id, ?)
     WHERE client_mutation_id = ?
       AND user_id = ?
       AND status IN ('pending', 'retry_wait')`,
    Date.now(),
    workspaceId ?? null,
    clientMutationId,
    userId,
  );

  return result.changes > 0;
}

export async function markCaptureSynced(
  userId: string,
  clientMutationId: string,
): Promise<void> {
  const db = await getQueueDatabase();
  const now = Date.now();
  await db.runAsync(
    `UPDATE capture_queue
     SET status = 'synced', synced_at = ?, updated_at = ?, last_error_code = NULL,
         media_uri = NULL
     WHERE client_mutation_id = ? AND user_id = ?`,
    now,
    now,
    clientMutationId,
    userId,
  );
}

export async function markCaptureRetry(
  userId: string,
  clientMutationId: string,
  attemptCount: number,
  nextRetryAt: number,
  errorCode: string,
): Promise<void> {
  const db = await getQueueDatabase();
  await db.runAsync(
    `UPDATE capture_queue
     SET status = 'retry_wait', attempt_count = ?, next_retry_at = ?,
         last_error_code = ?, updated_at = ?
     WHERE client_mutation_id = ? AND user_id = ?`,
    attemptCount,
    nextRetryAt,
    errorCode,
    Date.now(),
    clientMutationId,
    userId,
  );
}

export async function markCaptureFailed(
  userId: string,
  clientMutationId: string,
  errorCode: string,
): Promise<void> {
  const db = await getQueueDatabase();
  await db.runAsync(
    `UPDATE capture_queue
     SET status = 'failed', last_error_code = ?, updated_at = ?
     WHERE client_mutation_id = ? AND user_id = ?`,
    errorCode,
    Date.now(),
    clientMutationId,
    userId,
  );
}

export async function retryCapture(userId: string, clientMutationId: string): Promise<boolean> {
  const db = await getQueueDatabase();
  const result = await db.runAsync(
    `UPDATE capture_queue
     SET status = 'pending', attempt_count = 0, next_retry_at = 0,
         last_error_code = NULL, updated_at = ?
     WHERE client_mutation_id = ?
       AND user_id = ?
       AND status IN ('failed', 'retry_wait')`,
    Date.now(),
    clientMutationId,
    userId,
  );

  return result.changes > 0;
}

export async function getCapture(
  userId: string,
  clientMutationId: string,
): Promise<QueuedCapture | null> {
  const db = await getQueueDatabase();
  const row = await db.getFirstAsync<CaptureQueueRow>(
    'SELECT * FROM capture_queue WHERE client_mutation_id = ? AND user_id = ?',
    clientMutationId,
    userId,
  );
  return row ? mapRow(row) : null;
}

export async function listQueuedMediaUris(): Promise<string[]> {
  const db = await getQueueDatabase();
  const rows = await db.getAllAsync<{ media_uri: string }>(
    "SELECT DISTINCT media_uri FROM capture_queue WHERE media_uri IS NOT NULL AND status != 'synced'",
  );
  return rows.map((row) => row.media_uri);
}

export async function listSyncedMediaUris(userId: string): Promise<string[]> {
  const db = await getQueueDatabase();
  const rows = await db.getAllAsync<{ media_uri: string }>(
    "SELECT DISTINCT media_uri FROM capture_queue WHERE user_id = ? AND status = 'synced' AND media_uri IS NOT NULL",
    userId,
  );
  return rows.map((row) => row.media_uri);
}

export async function removeCapture(userId: string, clientMutationId: string): Promise<boolean> {
  const db = await getQueueDatabase();
  const result = await db.runAsync(
    'DELETE FROM capture_queue WHERE client_mutation_id = ? AND user_id = ?',
    clientMutationId,
    userId,
  );

  return result.changes > 0;
}

export async function clearSyncedCaptures(userId: string): Promise<number> {
  const db = await getQueueDatabase();
  const result = await db.runAsync(
    "DELETE FROM capture_queue WHERE user_id = ? AND status = 'synced'",
    userId,
  );
  return result.changes;
}

export async function getQueueSummary(userId: string): Promise<QueueSummary> {
  const db = await getQueueDatabase();
  const rows = await db.getAllAsync<CountRow>(
    'SELECT status, COUNT(*) as count FROM capture_queue WHERE user_id = ? GROUP BY status',
    userId,
  );

  const summary: QueueSummary = {
    pending: 0,
    syncing: 0,
    synced: 0,
    retryWait: 0,
    failed: 0,
  };

  for (const row of rows) {
    if (row.status === 'pending') summary.pending = row.count;
    if (row.status === 'syncing') summary.syncing = row.count;
    if (row.status === 'synced') summary.synced = row.count;
    if (row.status === 'retry_wait') summary.retryWait = row.count;
    if (row.status === 'failed') summary.failed = row.count;
  }

  return summary;
}

export async function listRecentCaptures(userId: string, limit = 10): Promise<QueuedCapture[]> {
  const db = await getQueueDatabase();
  const rows = await db.getAllAsync<CaptureQueueRow>(
    'SELECT * FROM capture_queue WHERE user_id = ? ORDER BY created_at DESC LIMIT ?',
    userId,
    limit,
  );
  return rows.map(mapRow);
}
