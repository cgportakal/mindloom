const BASE_DELAY_MS = 1_000;
const MAX_DELAY_MS = 5 * 60 * 1_000;
const MAX_EXPONENT = 30;

export function retryDelayMs(attemptCount: number): number {
  const attempt = Number.isFinite(attemptCount) ? Math.max(Math.floor(attemptCount), 1) : 1;
  const delay = BASE_DELAY_MS * 2 ** Math.min(attempt - 1, MAX_EXPONENT);
  return Math.min(delay, MAX_DELAY_MS);
}
