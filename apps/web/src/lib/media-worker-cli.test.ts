import { describe, expect, it, vi } from 'vitest';
import { runMediaWorkerOnce } from './media-worker-cli';

const baseResult = {
  claimed: 1,
  completed: 1,
  skipped: 0,
  failed: 0,
  retried: 0,
};

describe('runMediaWorkerOnce', () => {
  it('logs batch counters and returns true on success', async () => {
    const log = vi.fn();
    const error = vi.fn();

    const ok = await runMediaWorkerOnce({
      processBatch: vi.fn(async () => baseResult),
      log,
      error,
      now: () => new Date('2026-12-17T20:00:00.000Z'),
    });

    expect(ok).toBe(true);
    expect(log).toHaveBeenCalledWith(
      JSON.stringify({ event: 'media_worker_once', at: '2026-12-17T20:00:00.000Z', ...baseResult }),
    );
    expect(error).not.toHaveBeenCalled();
  });

  it('returns false when a batch contains failed or retried items', async () => {
    const log = vi.fn();
    const error = vi.fn();

    const ok = await runMediaWorkerOnce({
      processBatch: vi.fn(async () => ({ ...baseResult, completed: 0, failed: 1 })),
      log,
      error,
    });

    expect(ok).toBe(false);
    expect(log).toHaveBeenCalledTimes(1);
    expect(error).toHaveBeenCalledWith(
      '[media-worker-once] batch_has_failures failed=1 retried=0',
    );
  });

  it('returns false and logs errors when the batch throws', async () => {
    const log = vi.fn();
    const error = vi.fn();

    const ok = await runMediaWorkerOnce({
      processBatch: vi.fn(async () => {
        throw new Error('MEDIA_QUEUE_READ_FAILED');
      }),
      log,
      error,
    });

    expect(ok).toBe(false);
    expect(log).not.toHaveBeenCalled();
    expect(error).toHaveBeenCalledWith('[media-worker-once] failed: MEDIA_QUEUE_READ_FAILED');
  });
});
