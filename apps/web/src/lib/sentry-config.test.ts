import { describe, expect, it } from 'vitest';
import {
  SENTRY_DSN,
  SENTRY_INGEST_ORIGIN,
  SENTRY_ORG,
  SENTRY_PROJECT,
  resolveSentryTracesSampleRate,
} from './sentry-config';
import { sanitizeSentryText, scrubSentryEvent } from './sentry-scrub';

describe('sanitizeSentryText', () => {
  it('redacts tokens, emails, database URLs and secret pairs', () => {
    const cleaned = sanitizeSentryText(
      'Bearer abc.def user@example.com postgresql://u:secret@host/db sb_secret_abcdefghijklmnop token=top-secret',
    );
    expect(cleaned).toContain('[redacted]');
    expect(cleaned).toContain('[redacted-email]');
    expect(cleaned).toContain('[redacted-database-url]');
    expect(cleaned).toContain('[redacted-token]');
    expect(cleaned).not.toContain('abc.def');
    expect(cleaned).not.toContain('user@example.com');
    expect(cleaned).not.toContain('sb_secret_');
    expect(cleaned).not.toContain('top-secret');
  });
});

describe('scrubSentryEvent', () => {
  it('drops user PII, request bodies/headers and scrubs nested fields', () => {
    const event = scrubSentryEvent({
      message: 'failed for user@example.com',
      user: { email: 'user@example.com', ip_address: '127.0.0.1' },
      request: {
        url: 'https://app.test/ideas?token=abc',
        data: { content: 'private note' },
        headers: { cookie: 'session=secret' },
        cookies: { session: 'secret' },
        method: 'POST',
      },
      exception: {
        values: [
          {
            type: 'Error',
            value: 'Bearer abc.def',
            stacktrace: { frames: [{ filename: '/app/src/action.ts', function: 'run' }] },
          },
        ],
      },
      extra: { note: 'token=abc', password: 'hunter2', route: '/ideas/1' },
      tags: { route: '/ideas/1?token=abc' },
      breadcrumbs: [{ message: 'mail user@example.com', data: { authorization: 'Bearer x' } }],
    });

    expect(event.user).toBeUndefined();
    expect(event.request?.data).toBeUndefined();
    expect(event.request?.headers).toBeUndefined();
    expect(event.request?.cookies).toBeUndefined();
    expect(event.message).toBe('failed for [redacted-email]');
    expect(event.exception?.values?.[0]?.value).toBe('Bearer [redacted]');
    expect(event.extra).toEqual({ route: '/ideas/1' });
    expect(event.tags).toEqual({ route: '/ideas/1?token=[redacted]' });
    expect(JSON.stringify(event)).not.toContain('user@example.com');
    expect(JSON.stringify(event)).not.toContain('hunter2');
    expect(JSON.stringify(event)).not.toContain('session=secret');
    expect(JSON.stringify(event)).not.toContain('private note');
  });

  it('drops free-form extra fields that are not allowlisted telemetry context', () => {
    const event = scrubSentryEvent({
      extra: {
        note: 'private note content',
        email: 'leak@example.com',
        authorization: 'Bearer topsecret',
        source: 'action',
        action: 'save',
      },
    });

    expect(event.extra).toEqual({ source: 'action', action: 'save' });
    expect(JSON.stringify(event)).not.toContain('private note content');
    expect(JSON.stringify(event)).not.toContain('leak@example.com');
    expect(JSON.stringify(event)).not.toContain('topsecret');
  });
});

describe('sentry-config', () => {
  it('parses trace sample overrides safely and exposes the public ingest origin', () => {
    expect(resolveSentryTracesSampleRate({ SENTRY_TRACES_SAMPLE_RATE: '0.25' })).toBe(0.25);
    expect(resolveSentryTracesSampleRate({ SENTRY_TRACES_SAMPLE_RATE: '2' })).toBe(1);
    expect(resolveSentryTracesSampleRate({ NODE_ENV: 'production' })).toBe(0.1);
    expect(resolveSentryTracesSampleRate({ NODE_ENV: 'development' })).toBe(1);
    expect(SENTRY_DSN).toContain(SENTRY_INGEST_ORIGIN.replace('https://', '@'));
    expect(SENTRY_INGEST_ORIGIN).toBe('https://o4512657817796608.ingest.de.sentry.io');
    expect(SENTRY_ORG).toBe('skymen');
    expect(SENTRY_PROJECT).toBe('mindloom');
  });
});
