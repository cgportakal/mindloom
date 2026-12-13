const MIN_INTERVAL_SECONDS = 5;
const MAX_INTERVAL_SECONDS = 3600;
const MAX_BACKOFF_MS = 300_000;

/**
 * Parses CLI arguments for the AI enrichment worker.
 * @param {string[]} argv
 * @returns {{once: boolean, intervalSeconds: number, help: boolean, error: string | null}}
 */
export function parseWorkerArgs(argv) {
  let once = false;
  let intervalSeconds = 60;
  let help = false;
  let error = null;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === '--once') {
      once = true;
      continue;
    }

    if (arg === '--help' || arg === '-h') {
      help = true;
      continue;
    }

    if (arg === '--interval' || arg.startsWith('--interval=')) {
      const raw = arg === '--interval' ? argv[index + 1] : arg.slice('--interval='.length);
      if (arg === '--interval') {
        index += 1;
      }

      const value = Number(raw);
      if (!Number.isInteger(value) || value < MIN_INTERVAL_SECONDS || value > MAX_INTERVAL_SECONDS) {
        error = `INVALID_INTERVAL: ${MIN_INTERVAL_SECONDS}-${MAX_INTERVAL_SECONDS} saniye olmali`;
        continue;
      }

      intervalSeconds = value;
      continue;
    }

    error = `UNKNOWN_ARGUMENT: ${arg}`;
  }

  return { once, intervalSeconds, help, error };
}

/**
 * Exponential backoff with a hard cap.
 * @param {number} consecutiveFailures
 * @param {number} baseIntervalMs
 * @returns {number}
 */
export function nextDelayMs(consecutiveFailures, baseIntervalMs) {
  const failures = Math.max(0, Math.floor(consecutiveFailures));
  const safeBase = Math.max(1000, Math.floor(baseIntervalMs));
  return Math.min(safeBase * 2 ** failures, MAX_BACKOFF_MS);
}

/**
 * Network/rate-limit failures are worth retrying; auth/config errors are not.
 * @param {number} status
 * @returns {boolean}
 */
export function isRetryableStatus(status) {
  return status === 429 || status >= 500;
}

/**
 * @param {number} status
 * @returns {boolean}
 */
export function shouldStopForStatus(status) {
  return status === 401 || status === 403;
}
