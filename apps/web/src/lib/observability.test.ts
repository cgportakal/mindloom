import { describe, expect, it, vi } from 'vitest';
import {
  buildObservabilityEvent,
  parseSentryDsn,
  reportServerError,
  sanitizeObservabilityText,
  sendSentryEvent,
} from './observability';

describe('sanitizeObservabilityText', () => {
  it('redacts tokens, emails, database URLs and secret key/value pairs', () => {
    const raw = [
      'Bearer abc.def-123',
      'user@example.com',
      'postgresql://postgres:supersecret@db.example.com/postgres',
      'sb_secret_abcdefghijklmnop',
      'tvly-abcdefghijklmnop',
      'AIzaSyA1234567890abcdefghijklmnop',
      'password=hunter2',
    ].join(' | ');

    const cleaned = sanitizeObservabilityText(raw);

    expect(cleaned).toContain('[redacted]');
    expect(cleaned).toContain('[redacted-email]');
    expect(cleaned).toContain('[redacted-database-url]');
    expect(cleaned).toContain('[redacted-token]');
    expect(cleaned).toContain('password=[redacted]');
    for (const secret of ['abc.def-123', 'user@example.com', 'supersecret', 'sb_secret_', 'tvly-', 'AIzaSy', 'hunter2']) {
      expect(cleaned).not.toContain(secret);
    }
  });

  it('flattens whitespace and truncates long text', () => {
    const cleaned = sanitizeObservabilityText(`line one\n\nline two ${'x'.repeat(700)}`, 80);
    expect(cleaned).toContain('line one line two');
    expect(cleaned.length).toBeLessThanOrEqual(80);
    expect(cleaned.endsWith('...')).toBe(true);
  });
});

describe('buildObservabilityEvent', () => {
  it('creates a scrubbed event with only allowlisted context fields', () => {
    const event = buildObservabilityEvent(
      new Error('failed for user@example.com with Bearer secret-token-123'),
      {
        source: 'next_request',
        route: '/ideas/123?token=abc',
        method: 'POST',
        routeType: 'action',
        code: 'token=abc',
        status: 500,
      },
      { SENTRY_ENVIRONMENT: 'preview', SENTRY_RELEASE: 'abc123', NODE_ENV: 'test' },
    );

    expect(event.event_id).toMatch(/^[a-f0-9]{32}$/);
    expect(event.environment).toBe('preview');
    expect(event.release).toBe('abc123');
    expect(event.tags.source).toBe('next_request');
    expect(event.tags.route).toBe('/ideas/123?token=[redacted]');
    expect(event.tags.route_type).toBe('action');
    expect(event.extra.status).toBe(500);
    expect(JSON.stringify(event)).not.toContain('user@example.com');
    expect(JSON.stringify(event)).not.toContain('secret-token-123');
    expect(JSON.stringify(event)).not.toContain('hunter2');
  });
});

describe('parseSentryDsn', () => {
  it('accepts standard DSNs and rejects malformed or non-http DSNs', () => {
    expect(parseSentryDsn(undefined)).toBeNull();
    expect(parseSentryDsn('not-a-dsn')).toBeNull();
    expect(parseSentryDsn('javascript://key@host/123')).toBeNull();
    expect(parseSentryDsn('https://key@o123.ingest.sentry.io/not-a-project')).toBeNull();
    expect(parseSentryDsn('https://publickey@o123.ingest.sentry.io/456')).toEqual({
      envelopeUrl:
        'https://o123.ingest.sentry.io/api/456/envelope/?sentry_key=publickey&sentry_version=7',
    });
  });
});

describe('reportServerError', () => {
  it('logs structured JSON and does not make a network call without a Sentry transport', async () => {
    const logger = { error: vi.fn() };
    const fetchImpl = vi.fn();
    vi.stubGlobal('fetch', fetchImpl);

    const event = await reportServerError(new Error('boom'), { route: '/api/test' }, {
      env: { NODE_ENV: 'test', SENTRY_DSN: 'https://key@o123.ingest.sentry.io/456' },
      logger,
    });
    vi.unstubAllGlobals();

    expect(event.tags.route).toBe('/api/test');
    expect(logger.error).toHaveBeenCalledTimes(1);
    expect(String(logger.error.mock.calls[0][0])).toContain('[mindloom][observability]');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('sends a Sentry-compatible envelope when invoked explicitly and never throws on failure', async () => {
    const logger = { error: vi.fn() };
    const fetchImpl = vi.fn().mockResolvedValue(new Response('{}', { status: 200 }));

    const event = await reportServerError(new Error('boom'), { action: 'capture' }, {
      env: { NODE_ENV: 'production' },
      logger,
    });

    const sent = await sendSentryEvent(
      event,
      'https://key@o123.ingest.sentry.io/456',
      fetchImpl as unknown as typeof fetch,
    );
    expect(sent).toBe(true);
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toContain('/api/456/envelope/?sentry_key=key');
    expect(init.method).toBe('POST');
    expect(String(init.body)).toContain(event.event_id);
    expect(String(init.body)).toContain('capture');

    fetchImpl.mockRejectedValueOnce(new Error('network down'));
    await expect(
      sendSentryEvent(event, 'https://key@o123.ingest.sentry.io/456', fetchImpl as unknown as typeof fetch),
    ).resolves.toBe(false);
  });
});
