import { describe, expect, it, vi } from 'vitest';

interface FakeDatabase {
  execAsync: (sql: string) => Promise<void>;
  runAsync: (sql: string, ...args: unknown[]) => Promise<{ changes: number }>;
  getFirstAsync: (sql: string, ...args: unknown[]) => Promise<unknown>;
  getAllAsync: (sql: string, ...args: unknown[]) => Promise<unknown[]>;
  withExclusiveTransactionAsync: (task: (txn: FakeDatabase) => Promise<void>) => Promise<void>;
}

const h = vi.hoisted(() => {
  const row = {
    client_mutation_id: 'cap-a',
    user_id: 'user-a',
    workspace_id: null,
    text: 'Kadıköy kahve fikri',
    locale: 'tr',
    capture_source: 'mobile_quick',
    captured_at: '2026-12-28T10:00:00.000Z',
    capture_kind: 'text',
    media_uri: null,
    media_mime_type: null,
    media_size_bytes: null,
    media_file_name: null,
    media_duration_ms: null,
    media_width: null,
    media_height: null,
    status: 'pending',
    attempt_count: 0,
    next_retry_at: 0,
    last_error_code: null,
    created_at: 1,
    updated_at: 1,
    synced_at: null,
  };
  const baseColumns = [
    'client_mutation_id',
    'text',
    'locale',
    'capture_source',
    'captured_at',
    'capture_kind',
    'media_uri',
    'media_mime_type',
    'media_size_bytes',
    'media_duration_ms',
    'media_width',
    'media_height',
    'media_file_name',
    'status',
    'attempt_count',
    'next_retry_at',
    'last_error_code',
    'created_at',
    'updated_at',
    'synced_at',
  ];
  const calls = {
    exec: [] as string[],
    run: [] as Array<{ sql: string; args: unknown[] }>,
    getFirst: [] as Array<{ sql: string; args: unknown[] }>,
    getAll: [] as Array<{ sql: string; args: unknown[] }>,
    transactions: 0,
  };
  const db: FakeDatabase = {
    execAsync: vi.fn(async (sql: string) => {
      calls.exec.push(sql);
    }),
    runAsync: vi.fn(async (sql: string, ...args: unknown[]) => {
      const params = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
      calls.run.push({ sql, args: params });
      return { changes: 1 };
    }),
    getFirstAsync: vi.fn(async (sql: string, ...args: unknown[]) => {
      calls.getFirst.push({ sql, args });
      if (sql.includes('PRAGMA user_version')) {
        return { user_version: 3 };
      }
      if (sql.includes('client_mutation_id = ? AND user_id = ?')) {
        return row;
      }
      if (sql.includes('COUNT(*)')) {
        return { count: 1 };
      }
      if (sql.includes('MIN(next_retry_at)')) {
        return { next_retry_at: 1234 };
      }
      return null;
    }),
    getAllAsync: vi.fn(async (sql: string, ...args: unknown[]) => {
      calls.getAll.push({ sql, args });
      if (sql.includes('PRAGMA table_info(capture_queue)')) {
        return baseColumns.map((name) => ({ name }));
      }
      if (sql.includes('GROUP BY status')) {
        return [{ status: 'pending', count: 1 }];
      }
      return [];
    }),
    withExclusiveTransactionAsync: vi.fn(async (task: (txn: FakeDatabase) => Promise<void>) => {
      calls.transactions += 1;
      await task(db);
    }),
  };
  const openDatabaseAsync = vi.fn(async () => db);
  return { row, calls, db, openDatabaseAsync };
});

vi.mock('expo-sqlite', () => ({ openDatabaseAsync: h.openDatabaseAsync }));

import {
  enqueueCapture,
  getNextCaptureRetryAt,
  getQueueDatabase,
  getQueueSummary,
  hasDueCaptures,
  listDueCaptures,
  listRecentCaptures,
} from './capture-queue';

describe('capture queue account isolation', () => {
  it('rejects enqueue without a user id before opening the database', async () => {
    await expect(
      enqueueCapture({
        clientMutationId: 'cap-a',
        userId: '   ',
        text: 'not',
        locale: 'tr',
        captureSource: 'mobile_quick',
      }),
    ).rejects.toThrow('QUEUE_USER_REQUIRED');
    expect(h.openDatabaseAsync).not.toHaveBeenCalled();
  });

  it('retries opening the queue database after a rejected open promise', async () => {
    h.openDatabaseAsync.mockRejectedValueOnce(new Error('OPEN_FAILED'));

    await expect(getQueueDatabase()).rejects.toThrow('OPEN_FAILED');
    const db = await getQueueDatabase();

    expect(db).toBe(h.db);
    expect(h.openDatabaseAsync).toHaveBeenCalledTimes(2);
  });

  it('migrates to v4 in a transaction with owner columns and stores user_id', async () => {
    await enqueueCapture({
      clientMutationId: 'cap-a',
      userId: 'user-a',
      text: 'Kadıköy kahve fikri',
      locale: 'tr',
      captureSource: 'mobile_quick',
    });

    const migrationSql = h.calls.exec.join('\n');
    expect(migrationSql).toContain('ADD COLUMN user_id TEXT');
    expect(migrationSql).toContain('ADD COLUMN workspace_id TEXT');
    expect(migrationSql).not.toContain('ADD COLUMN media_file_name');
    expect(migrationSql).toContain('PRAGMA user_version = 4');

    expect(h.calls.transactions).toBeGreaterThanOrEqual(1);
    expect(
      h.calls.getAll.some(
        (call) => call.sql === 'PRAGMA table_info(capture_queue)',
      ),
    ).toBe(true);

    const orphanRun = h.calls.run.find((call) => call.sql.includes("status = 'orphaned'"));
    expect(orphanRun?.sql).toContain('WHERE user_id IS NULL');

    const insertCall = h.calls.run.find((call) => call.sql.includes('INSERT OR IGNORE INTO capture_queue'));
    expect(insertCall?.args[0]).toBe('cap-a');
    expect(insertCall?.args[1]).toBe('user-a');
  });

  it('scopes reads and updates to the provided user id', async () => {
    await hasDueCaptures('user-a', 100);
    await getNextCaptureRetryAt('user-a');
    await listDueCaptures('user-a', 100);
    await getQueueSummary('user-a');
    await listRecentCaptures('user-a', 5);

    expect(h.calls.getFirst.some((call) => call.sql.includes('user_id = ?') && call.args[0] === 'user-a')).toBe(true);
    expect(h.calls.getFirst.some((call) => call.sql.includes('MIN(next_retry_at)') && call.args[0] === 'user-a')).toBe(true);
    expect(h.calls.getAll.some((call) => call.sql.includes('user_id = ?') && call.args[0] === 'user-a')).toBe(true);
    expect(h.calls.getAll.some((call) => call.sql.includes('user_id = ?') && call.args[0] === 'user-a' && call.args[1] === 5)).toBe(true);
  });

  it('reads the earliest planned retry timestamp for the active user', async () => {
    await expect(getNextCaptureRetryAt('user-a')).resolves.toBe(1234);
    const call = h.calls.getFirst.find((entry) => entry.sql.includes('MIN(next_retry_at)'));
    expect(call?.sql).toContain("status IN ('pending', 'retry_wait')");
    expect(call?.args).toEqual(['user-a']);
  });
});
