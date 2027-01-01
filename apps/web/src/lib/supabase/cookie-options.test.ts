import { describe, expect, it } from 'vitest';
import { SUPABASE_COOKIE_OPTIONS } from './cookie-options';

describe('SUPABASE_COOKIE_OPTIONS', () => {
  it('sets explicit httpOnly, lax, path and secure flags', () => {
    expect(SUPABASE_COOKIE_OPTIONS.httpOnly).toBe(true);
    expect(SUPABASE_COOKIE_OPTIONS.sameSite).toBe('lax');
    expect(SUPABASE_COOKIE_OPTIONS.path).toBe('/');
    expect(typeof SUPABASE_COOKIE_OPTIONS.secure).toBe('boolean');
  });
});
