import * as SQLite from 'expo-sqlite';
import type { CaptureSource, Locale } from '@mindloom/shared';

export type QueueStatus = 'pending' | 'syncing' | 'synced' | 'retry_wait' | 'failed';

export interface QueuedCapture {
  clientMutationId: string;
  text: string;
  locale: Locale;
  captureSource: CaptureSource;
  capturedAt: string | null;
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
  text: string;
  locale: Locale;
  captureSource: CaptureSource;
  capturedAt?: string;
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
  text: string;
  locale: Locale;
  capture_source: CaptureSource;
  captured_at: string | null;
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
const DATABASE_VERSION = 1;
let databasePromise: Promise<SQLite.SQLiteDatabase> | null = null;

function mapRow(row: CaptureQueueRow): QueuedCapture {
  return {
    clientMutationId: row.client_mutation_id,
    text: row.text,
    locale: row.locale,
    captureSource: row.capture_source,
    capturedAt: row.captured_at,
    status: row.status,
    attemptCount: row.attempt_count,
    nextRetryAt: row.next_retry_at,
    lastErrorCode: row.last_error_code,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    syncedAt: row.synced_at,
  };
}

async function openQueueDatabase(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');

  const versionRow = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const currentVersion = versionRow?.user_version ?? 0;

  if (currentVersion < DATABASE_VERSION) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS capture_queue (
        client_mutation_id TEXT PRIMARY KEY NOT NULL,
        text TEXT NOT NULL,
        locale TEXT NOT NULL,
        capture_source TEXT NOT NULL,
        captured_at TEXT,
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
      PRAGMA user_version = ${DATABASE_VERSION};
    `);
  }

  await db.runAsync(
    `UPDATE capture_queue
     SET status = 'retry_wait', next_retry_at = 0, updated_at = ?
     WHERE status = 'syncing'`,
    Date.now(),
  );

  return db;
}

export function getQueueDatabase(): Promise<SQLite.SQLiteDatabase> {
  databasePromise ??= openQueueDatabase();
  return databasePromise;
}

export async function enqueueCapture(input: EnqueueCaptureInput): Promise<QueuedCapture> {
  const db = await getQueueDatabase();
  const now = Date.now();

  await db.runAsync(
    `INSERT OR IGNORE INTO capture_queue (
      client_mutation_id, text, locale, capture_source, captured_at, status,
      attempt_count, next_retry_at, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, 'pending', 0, 0, ?, ?)`,
    [
      input.clientMutationId,
      input.text,
      input.locale,
      input.captureSource,
      input.capturedAt ?? new Date(now).toISOString(),
      now,
      now,
    ],
  );

  const row = await db.getFirstAsync<CaptureQueueRow>(
    'SELECT * FROM capture_queue WHERE client_mutation_id = ?',
    input.clientMutationId,
  );

  if (!row) {
    throw new Error('QUEUE_INSERT_FAILED');
  }

  return mapRow(row);
}

export async function hasDueCaptures(now = Date.now()): Promise<boolean> {
  const db = await getQueueDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    `SELECT COUNT(*) as count FROM capture_queue
     WHERE status IN ('pending', 'retry_wait')
       AND next_retry_at <= ?`,
    now,
  );

  return (row?.count ?? 0) > 0;
}

export async function listDueCaptures(now = Date.now()): Promise<QueuedCapture[]> {
  const db = await getQueueDatabase();
  const rows = await db.getAllAsync<CaptureQueueRow>(
    `SELECT * FROM capture_queue
     WHERE status IN ('pending', 'retry_wait')
       AND next_retry_at <= ?
     ORDER BY created_at ASC
     LIMIT 20`,
    now,
  );

  return rows.map(mapRow);
}

export async function markCaptureSyncing(clientMutationId: string): Promise<boolean> {
  const db = await getQueueDatabase();
  const result = await db.runAsync(
    `UPDATE capture_queue
     SET status = 'syncing', updated_at = ?
     WHERE client_mutation_id = ?
       AND status IN ('pending', 'retry_wait')`,
    Date.now(),
    clientMutationId,
  );

  return result.changes > 0;
}

export async function markCaptureSynced(clientMutationId: string): Promise<void> {
  const db = await getQueueDatabase();
  const now = Date.now();
  await db.runAsync(
    `UPDATE capture_queue
     SET status = 'synced', synced_at = ?, updated_at = ?, last_error_code = NULL
     WHERE client_mutation_id = ?`,
    now,
    now,
    clientMutationId,
  );
}

export async function markCaptureRetry(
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
     WHERE client_mutation_id = ?`,
    attemptCount,
    nextRetryAt,
    errorCode,
    Date.now(),
    clientMutationId,
  );
}

export async function markCaptureFailed(
  clientMutationId: string,
  errorCode: string,
): Promise<void> {
  const db = await getQueueDatabase();
  await db.runAsync(
    `UPDATE capture_queue
     SET status = 'failed', last_error_code = ?, updated_at = ?
     WHERE client_mutation_id = ?`,
    errorCode,
    Date.now(),
    clientMutationId,
  );
}

export async function retryCapture(clientMutationId: string): Promise<boolean> {
  const db = await getQueueDatabase();
  const result = await db.runAsync(
    `UPDATE capture_queue
     SET status = 'pending', attempt_count = 0, next_retry_at = 0,
         last_error_code = NULL, updated_at = ?
     WHERE client_mutation_id = ?
       AND status IN ('failed', 'retry_wait')`,
    Date.now(),
    clientMutationId,
  );

  return result.changes > 0;
}

export async function removeCapture(clientMutationId: string): Promise<boolean> {
  const db = await getQueueDatabase();
  const result = await db.runAsync(
    'DELETE FROM capture_queue WHERE client_mutation_id = ?',
    clientMutationId,
  );

  return result.changes > 0;
}

export async function clearSyncedCaptures(): Promise<number> {
  const db = await getQueueDatabase();
  const result = await db.runAsync("DELETE FROM capture_queue WHERE status = 'synced'");
  return result.changes;
}

export async function getQueueSummary(): Promise<QueueSummary> {
  const db = await getQueueDatabase();
  const rows = await db.getAllAsync<CountRow>(
    'SELECT status, COUNT(*) as count FROM capture_queue GROUP BY status',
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

export async function listRecentCaptures(limit = 10): Promise<QueuedCapture[]> {
  const db = await getQueueDatabase();
  const rows = await db.getAllAsync<CaptureQueueRow>(
    'SELECT * FROM capture_queue ORDER BY created_at DESC LIMIT ?',
    limit,
  );
  return rows.map(mapRow);
}
