const BASE_DELAY_MS = 1_000;
const MAX_DELAY_MS = 5 * 60 * 1_000;

export function retryDelayMs(attemptCount: number): number {
  const exponent = Math.min(Math.max(attemptCount, 1), 8);
  return Math.min(BASE_DELAY_MS * 2 ** (exponent - 1), MAX_DELAY_MS);
}
