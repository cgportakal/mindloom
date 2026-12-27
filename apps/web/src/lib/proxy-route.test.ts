import { describe, expect, it } from 'vitest';
import { hasSupabaseSessionCookie, isProtectedAppPath } from './proxy-route';

describe('isProtectedAppPath', () => {
  it('matches protected app routes and their nested paths', () => {
    expect(isProtectedAppPath('/ideas')).toBe(true);
    expect(isProtectedAppPath('/ideas/123')).toBe(true);
    expect(isProtectedAppPath('/vault')).toBe(true);
    expect(isProtectedAppPath('/media')).toBe(true);
    expect(isProtectedAppPath('/reader/abc')).toBe(true);
    expect(isProtectedAppPath('/settings/ai')).toBe(true);
  });

  it('does not match public routes or prefix lookalikes', () => {
    expect(isProtectedAppPath('/')).toBe(false);
    expect(isProtectedAppPath('/login')).toBe(false);
    expect(isProtectedAppPath('/auth/callback')).toBe(false);
    expect(isProtectedAppPath('/api/health')).toBe(false);
    expect(isProtectedAppPath('/ideas-archive')).toBe(false);
    expect(isProtectedAppPath('/settingsx')).toBe(false);
  });
});

describe('hasSupabaseSessionCookie', () => {
  it('detects regular and chunked Supabase session cookies', () => {
    expect(hasSupabaseSessionCookie([{ name: 'sb-project-auth-token' }])).toBe(true);
    expect(hasSupabaseSessionCookie([{ name: 'sb-project-auth-token.0' }])).toBe(true);
    expect(
      hasSupabaseSessionCookie([{ name: 'theme' }, { name: 'sb-project-auth-token.1' }]),
    ).toBe(true);
  });

  it('ignores unrelated and lookalike cookies', () => {
    expect(hasSupabaseSessionCookie([])).toBe(false);
    expect(hasSupabaseSessionCookie([{ name: 'mindloom_locale' }])).toBe(false);
    expect(hasSupabaseSessionCookie([{ name: 'sb-project-auth-token-extra' }])).toBe(false);
    expect(hasSupabaseSessionCookie([{ name: 'x-sb-project-auth-token' }])).toBe(false);
  });
});
