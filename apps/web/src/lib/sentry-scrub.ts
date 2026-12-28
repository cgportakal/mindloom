const MAX_TEXT_LENGTH = 500;

function normalizeText(value: string): string {
  return value.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Pure browser/server-safe scrubber for Sentry payloads. Mirrors the
 * redaction rules of lib/observability.ts without Node-only imports.
 */
export function sanitizeSentryText(value: string, maxLength = MAX_TEXT_LENGTH): string {
  const redacted = normalizeText(value)
    .replace(/postgres(?:ql)?:\/\/[^\s"'`]+/gi, '[redacted-database-url]')
    .replace(
      /\b(?:sb_(?:secret|publishable)_[A-Za-z0-9_-]+|tvly-[A-Za-z0-9_-]+|AIza[0-9A-Za-z_-]{10,}|sk[-_][A-Za-z0-9_-]{10,}|gh[pousr]_[A-Za-z0-9]{10,}|eyJ[A-Za-z0-9._-]{20,})\b/g,
      '[redacted-token]',
    )
    .replace(/\b(Bearer)\s+[A-Za-z0-9._~+/=-]+/gi, '$1 [redacted]')
    .replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g, '[redacted-email]')
    .replace(
      /\b(password|passwd|secret|token|api[_-]?key|apikey|authorization)\s*[:=]\s*[^\s,;]+/gi,
      '$1=[redacted]',
    );

  return redacted.length > maxLength ? `${redacted.slice(0, maxLength - 3)}...` : redacted;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Only structured telemetry context fields may reach Sentry's `extra` bag.
 * Free-form extras are dropped because note text or user content cannot be
 * reliably detected by pattern redaction.
 */
const SAFE_EXTRA_KEYS = new Set([
  'source',
  'action',
  'route',
  'method',
  'routeType',
  'routerKind',
  'renderSource',
  'code',
  'status',
]);

function scrubValue(value: unknown, depth: number, seen: WeakSet<object>): unknown {
  if (typeof value === 'string') {
    return sanitizeSentryText(value);
  }
  if (depth > 6) {
    return '[truncated]';
  }
  if (Array.isArray(value)) {
    return value.slice(0, 50).map((item) => scrubValue(item, depth + 1, seen));
  }
  if (!isRecord(value)) {
    return value;
  }
  if (seen.has(value)) {
    return '[circular]';
  }
  seen.add(value);
  const result: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value)) {
    if (/password|secret|token|authorization|cookie|api[_-]?key/i.test(key)) {
      result[key] = '[redacted]';
      continue;
    }
    result[key] = scrubValue(item, depth + 1, seen);
  }
  seen.delete(value);
  return result;
}

/**
 * beforeSend hook for Sentry server, edge and browser configs. Drops user PII
 * and request bodies/headers and redacts common secret/email shapes recursively.
 */
export function scrubSentryEvent<T extends object>(event: T): T {
  if (!isRecord(event)) {
    return event;
  }

  const copy: Record<string, unknown> = { ...event };
  delete copy.user;

  if (typeof copy.message === 'string') {
    copy.message = sanitizeSentryText(copy.message);
  }

  if (isRecord(copy.request)) {
    const request = { ...copy.request };
    delete request.data;
    delete request.cookies;
    delete request.headers;
    delete request.env;
    if (typeof request.url === 'string') {
      request.url = sanitizeSentryText(request.url);
    }
    if (typeof request.query_string === 'string') {
      request.query_string = sanitizeSentryText(request.query_string);
    }
    copy.request = request;
  }

  if (isRecord(copy.exception) && Array.isArray(copy.exception.values)) {
    copy.exception = {
      ...copy.exception,
      values: copy.exception.values.map((entry) => {
        if (!isRecord(entry)) {
          return entry;
        }
        const scrubbed: Record<string, unknown> = { ...entry };
        if (typeof scrubbed.value === 'string') {
          scrubbed.value = sanitizeSentryText(scrubbed.value);
        }
        if (isRecord(scrubbed.stacktrace) && Array.isArray(scrubbed.stacktrace.frames)) {
          scrubbed.stacktrace = {
            ...scrubbed.stacktrace,
            frames: scrubValue(scrubbed.stacktrace.frames, 0, new WeakSet()),
          };
        }
        return scrubbed;
      }),
    };
  }

  const seen = new WeakSet<object>();
  if ('extra' in copy) {
    if (isRecord(copy.extra)) {
      const safeExtra: Record<string, unknown> = {};
      for (const [key, item] of Object.entries(copy.extra)) {
        if (SAFE_EXTRA_KEYS.has(key)) {
          safeExtra[key] = scrubValue(item, 0, seen);
        }
      }
      if (Object.keys(safeExtra).length > 0) {
        copy.extra = safeExtra;
      } else {
        delete copy.extra;
      }
    } else {
      delete copy.extra;
    }
  }
  for (const key of ['contexts', 'tags', 'breadcrumbs']) {
    if (key in copy) {
      copy[key] = scrubValue(copy[key], 0, seen);
    }
  }

  return copy as T;
}
