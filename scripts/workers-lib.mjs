export const DEFAULT_WORKER_BASE_URL = 'http://127.0.0.1:3000';

export const WORKER_ENDPOINTS = [
  { name: 'ai', path: '/api/ai/worker' },
  { name: 'media', path: '/api/media/worker' },
  { name: 'embed', path: '/api/embed/worker' },
];

const VALID_WORKERS = new Set(['ai', 'media', 'embed', 'reminders']);

/**
 * `WORKERS=ai,media` gibi bir listeyi doğrular. Boş/verilmemişse tümü açıktır.
 * @param {string | undefined} raw
 * @returns {Set<string>}
 */
export function selectWorkers(raw) {
  const value = (raw ?? '').trim();
  if (!value) {
    return new Set(['ai', 'media', 'embed', 'reminders']);
  }

  const selected = new Set();
  for (const item of value.split(',')) {
    const name = item.trim().toLowerCase();
    if (!name) {
      continue;
    }
    if (!VALID_WORKERS.has(name)) {
      throw new Error(`UNKNOWN_WORKER: ${name}`);
    }
    selected.add(name);
  }

  if (selected.size === 0) {
    return new Set(['ai', 'media', 'embed', 'reminders']);
  }

  return selected;
}

/**
 * @param {string | undefined} baseUrl
 * @returns {string}
 */
export function normalizeBaseUrl(baseUrl) {
  const value = (baseUrl ?? '').trim() || DEFAULT_WORKER_BASE_URL;
  return value.replace(/\/+$/, '');
}

/**
 * @param {string} baseUrl
 * @param {string} path
 * @returns {string}
 */
export function buildEndpointUrl(baseUrl, path) {
  const normalized = normalizeBaseUrl(baseUrl);
  const suffix = path.startsWith('/') ? path : `/${path}`;
  return `${normalized}${suffix}`;
}

/**
 * @param {Array<{ ok: boolean }>} results
 * @returns {{ attempted: number, succeeded: number, failed: number, allFailed: boolean }}
 */
export function summarizeRun(results) {
  const attempted = results.length;
  const succeeded = results.filter((item) => item.ok).length;
  const failed = attempted - succeeded;

  return {
    attempted,
    succeeded,
    failed,
    allFailed: attempted > 0 && succeeded === 0,
  };
}

/**
 * Tek seferlik çalışmada çıkış kodu: hiçbir iş başarılı değilse 1.
 * @param {Array<{ ok: boolean }>} results
 * @returns {number}
 */
export function exitCodeForRun(results) {
  return summarizeRun(results).allFailed ? 1 : 0;
}
