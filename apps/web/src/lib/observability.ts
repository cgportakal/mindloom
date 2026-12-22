import { randomUUID } from 'node:crypto';

export interface ObservabilityContext {
  source?: string;
  action?: string;
  route?: string;
  method?: string;
  routeType?: string;
  routerKind?: string;
  renderSource?: string;
  code?: string;
  status?: number;
}

export interface ObservabilityLogEvent {
  event_id: string;
  timestamp: number;
  level: 'error';
  platform: 'node';
  environment: string;
  release?: string;
  tags: Record<string, string>;
  extra: ObservabilityContext;
  exception: {
    values: Array<{
      type: string;
      value: string;
    }>;
  };
}

export interface ObservabilityOptions {
  env?: Record<string, string | undefined>;
  fetchImpl?: typeof fetch;
  logger?: Pick<Console, 'error'>;
}

const MAX_TEXT_LENGTH = 500;

function normalizeText(value: string): string {
  return value.replace(/\r?\n/g, ' ').replace(/\s+/g, ' ').trim();
}

/**
 * Removes common secret shapes and PII from error text before it reaches logs
 * or an external error tracker. Never attach request headers, cookies or note
 * content to an observability event in the first place.
 */
export function sanitizeObservabilityText(value: string, maxLength = MAX_TEXT_LENGTH): string {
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

function safeField(value: string | undefined, maxLength: number): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }
  const cleaned = sanitizeObservabilityText(value, maxLength);
  return cleaned || undefined;
}

function errorDetails(error: unknown): { type: string; value: string } {
  if (error instanceof Error) {
    return {
      type: safeField(error.name, 120) ?? 'Error',
      value: safeField(error.message, MAX_TEXT_LENGTH) ?? 'Unknown error',
    };
  }
  return {
    type: 'UnknownError',
    value: safeField(String(error), MAX_TEXT_LENGTH) ?? 'Unknown error',
  };
}

function buildTags(context: ObservabilityContext): Record<string, string> {
  const tags: Record<string, string> = {};
  const source = safeField(context.source, 120);
  const action = safeField(context.action, 120);
  const route = safeField(context.route, 300);
  const method = safeField(context.method, 16);
  const routeType = safeField(context.routeType, 40);
  const routerKind = safeField(context.routerKind, 60);
  const renderSource = safeField(context.renderSource, 80);
  const code = safeField(context.code, 80);

  if (source) tags.source = source;
  if (action) tags.action = action;
  if (route) tags.route = route;
  if (method) tags.method = method;
  if (routeType) tags.route_type = routeType;
  if (routerKind) tags.router_kind = routerKind;
  if (renderSource) tags.render_source = renderSource;
  if (code) tags.code = code;
  return tags;
}

function buildExtra(context: ObservabilityContext): ObservabilityContext {
  const extra: ObservabilityContext = {};
  for (const key of [
    'source',
    'action',
    'route',
    'method',
    'routeType',
    'routerKind',
    'renderSource',
    'code',
  ] as const) {
    const value = safeField(context[key], 300);
    if (value) {
      extra[key] = value;
    }
  }
  if (typeof context.status === 'number' && Number.isFinite(context.status)) {
    extra.status = Math.trunc(context.status);
  }
  return extra;
}

export function buildObservabilityEvent(
  error: unknown,
  context: ObservabilityContext = {},
  env: Record<string, string | undefined> = process.env,
): ObservabilityLogEvent {
  const environment =
    safeField(env.SENTRY_ENVIRONMENT, 60) ?? safeField(env.VERCEL_ENV, 60) ?? env.NODE_ENV ?? 'production';
  const release = safeField(env.SENTRY_RELEASE, 120) ?? safeField(env.VERCEL_GIT_COMMIT_SHA, 120);

  return {
    event_id: randomUUID().replace(/-/g, ''),
    timestamp: Math.floor(Date.now() / 1000),
    level: 'error',
    platform: 'node',
    environment,
    ...(release ? { release } : {}),
    tags: buildTags(context),
    extra: buildExtra(context),
    exception: {
      values: [errorDetails(error)],
    },
  };
}

export interface ParsedSentryDsn {
  envelopeUrl: string;
}

export function parseSentryDsn(raw: string | undefined): ParsedSentryDsn | null {
  if (!raw || !raw.trim()) {
    return null;
  }

  try {
    const url = new URL(raw.trim());
    if (
      (url.protocol !== 'https:' && url.protocol !== 'http:') ||
      !url.username ||
      !url.hostname
    ) {
      return null;
    }
    const segments = url.pathname.split('/').filter(Boolean);
    const projectId = segments.pop();
    if (!projectId || !/^\d+$/.test(projectId)) {
      return null;
    }
    const key = decodeURIComponent(url.username);
    if (!key) {
      return null;
    }
    const basePath = segments.length > 0 ? `/${segments.join('/')}` : '';
    return {
      envelopeUrl:
        `${url.protocol}//${url.host}${basePath}/api/${projectId}/envelope/` +
        `?sentry_key=${encodeURIComponent(key)}&sentry_version=7`,
    };
  } catch {
    return null;
  }
}

export async function sendSentryEvent(
  event: ObservabilityLogEvent,
  dsn: string | undefined,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 3000,
): Promise<boolean> {
  const parsed = parseSentryDsn(dsn);
  if (!parsed) {
    return false;
  }

  const envelopeHeader = JSON.stringify({
    event_id: event.event_id,
    sent_at: new Date(event.timestamp * 1000).toISOString(),
  });
  const itemHeader = JSON.stringify({ type: 'event' });
  const body = `${envelopeHeader}\n${itemHeader}\n${JSON.stringify(event)}`;

  try {
    const response = await fetchImpl(parsed.envelopeUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/x-sentry-envelope' },
      body,
      signal: AbortSignal.timeout(timeoutMs),
    });
    return response.ok;
  } catch {
    return false;
  }
}

/**
 * Reports a server error without ever throwing. Structured JSON logs are the
 * baseline fallback; when SENTRY_DSN is configured the same scrubbed event is
 * sent to a Sentry-compatible envelope endpoint.
 */
export async function reportServerError(
  error: unknown,
  context: ObservabilityContext = {},
  options: ObservabilityOptions = {},
): Promise<ObservabilityLogEvent> {
  const env = options.env ?? process.env;
  const logger = options.logger ?? console;
  const event = buildObservabilityEvent(error, context, env);

  try {
    logger.error(`[mindloom][observability] ${JSON.stringify(event)}`);
  } catch {
    // Logging must never break the original request/response flow.
  }

  try {
    await sendSentryEvent(event, env.SENTRY_DSN, options.fetchImpl ?? fetch);
  } catch {
    // Best-effort error reporting only.
  }

  return event;
}
