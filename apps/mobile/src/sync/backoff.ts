const BASE_DELAY_MS = 1_000;
const MAX_DELAY_MS = 5 * 60 * 1_000;
const MAX_EXPONENT = 30;

export const MAX_SYNC_ATTEMPTS = 10;
export const SYNC_IDLE_POLL_MS = 30_000;

function clampUnit(value: number): number {
  if (!Number.isFinite(value)) {
    return 0;
  }
  return Math.min(Math.max(value, 0), 1);
}

/**
 * Full-jitter exponential backoff: the cap grows exponentially, while the
 * actual delay is random between 0 and the cap to avoid thundering herds.
 */
export function retryDelayMs(
  attemptCount: number,
  random: () => number = Math.random,
): number {
  const attempt = Number.isFinite(attemptCount) ? Math.max(Math.floor(attemptCount), 1) : 1;
  const delay = BASE_DELAY_MS * 2 ** Math.min(attempt - 1, MAX_EXPONENT);
  const capped = Math.min(delay, MAX_DELAY_MS);
  return Math.floor(capped * clampUnit(random()));
}

export function nextSyncPollDelayMs(
  nextRetryAt: number | null | undefined,
  now: number = Date.now(),
  idleDelayMs: number = SYNC_IDLE_POLL_MS,
): number {
  if (
    nextRetryAt === null ||
    nextRetryAt === undefined ||
    !Number.isFinite(nextRetryAt)
  ) {
    return idleDelayMs;
  }

  if (!Number.isFinite(now)) {
    return idleDelayMs;
  }

  return Math.max(0, Math.min(nextRetryAt - now, MAX_DELAY_MS));
}
