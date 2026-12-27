import { describe, expect, it } from 'vitest';
import { buildContentSecurityPolicy, createCspNonce } from './csp';

describe('buildContentSecurityPolicy', () => {
  it('builds a strict production policy with nonce scripts and media origins', () => {
    const policy = buildContentSecurityPolicy({
      nonce: 'nonce-123',
      supabaseUrl: 'https://project.supabase.co/',
    });

    expect(policy).toContain("default-src 'self'");
    expect(policy).toContain("base-uri 'self'");
    expect(policy).toContain("object-src 'none'");
    expect(policy).toContain("frame-ancestors 'none'");
    expect(policy).toContain("form-action 'self'");
    expect(policy).toContain("script-src 'self' 'nonce-nonce-123' 'strict-dynamic'");
    expect(policy).not.toContain("'unsafe-eval'");
    expect(policy).not.toContain("script-src 'self' 'unsafe-inline'");
    expect(policy).toContain("style-src 'self' 'unsafe-inline'");
    expect(policy).toContain(
      "img-src 'self' data: blob: https://project.supabase.co https://image.tmdb.org https://books.google.com https://books.googleusercontent.com https://covers.openlibrary.org",
    );
    expect(policy).not.toContain("img-src 'self' https: data:");
    expect(policy).toContain("media-src 'self' https: blob: https://project.supabase.co");
    expect(policy).toContain("connect-src 'self' https://o4512657817796608.ingest.de.sentry.io https://project.supabase.co");
    expect(policy).toContain(
      'frame-src https://project.supabase.co https://www.youtube-nocookie.com https://youtube-nocookie.com https://www.youtube.com https://youtube.com https://open.spotify.com',
    );
    expect(policy).not.toMatch(/frame-src[^;]*\bhttps:(?:\s|;|$)/);
    expect(policy).toContain('upgrade-insecure-requests');
    expect(policy).not.toContain('\n');
  });

  it('allows dev eval, websocket HMR, and local http Supabase media only in development', () => {
    const policy = buildContentSecurityPolicy({
      nonce: 'dev-nonce',
      supabaseUrl: 'http://127.0.0.1:54321/',
      isDev: true,
    });

    expect(policy).toContain("script-src 'self' 'nonce-dev-nonce' 'strict-dynamic' 'unsafe-eval'");
    expect(policy).toContain("connect-src 'self' https://o4512657817796608.ingest.de.sentry.io http://127.0.0.1:54321 ws:");
    expect(policy).toContain("img-src 'self' data: blob: http://127.0.0.1:54321 https://image.tmdb.org");
    expect(policy).toContain("media-src 'self' https: blob: http://127.0.0.1:54321");
    expect(policy).toContain(
      'frame-src http://127.0.0.1:54321 https://www.youtube-nocookie.com https://youtube-nocookie.com https://www.youtube.com https://youtube.com https://open.spotify.com',
    );
    expect(policy).not.toContain('upgrade-insecure-requests');
  });

  it('ignores malformed or non-http Supabase URLs', () => {
    const policy = buildContentSecurityPolicy({
      nonce: 'abc',
      supabaseUrl: 'javascript:alert(1)',
    });

    expect(policy).toContain("connect-src 'self' https://o4512657817796608.ingest.de.sentry.io");
    expect(policy).not.toContain('javascript:');
  });
});

describe('createCspNonce', () => {
  it('creates unique base64 nonces without whitespace', () => {
    const first = createCspNonce();
    const second = createCspNonce();

    expect(first).not.toBe(second);
    expect(first).toMatch(/^[A-Za-z0-9+/=]+$/);
    expect(second).toMatch(/^[A-Za-z0-9+/=]+$/);
  });
});
