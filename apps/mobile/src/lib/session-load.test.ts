import { describe, expect, it, vi } from 'vitest';
import type { Session } from '@supabase/supabase-js';
import { loadSessionOnce, type SessionSource } from './session-load';

function source(getSession: SessionSource['auth']['getSession']): SessionSource {
  return { auth: { getSession } };
}

describe('loadSessionOnce', () => {
  it('returns the session when getSession resolves', async () => {
    const session = { access_token: 'token' } as Session;
    const result = await loadSessionOnce(
      source(vi.fn(async () => ({ data: { session }, error: null }))),
    );

    expect(result).toEqual({ session, error: false });
  });

  it('returns an error state when getSession rejects', async () => {
    const result = await loadSessionOnce(
      source(vi.fn(async () => { throw new Error('SESSION_REJECTED'); })),
    );

    expect(result).toEqual({ session: null, error: true });
  });

  it('returns an error state when getSession returns an auth error', async () => {
    const result = await loadSessionOnce(
      source(vi.fn(async () => ({ data: { session: null }, error: new Error('AUTH_ERROR') }))),
    );

    expect(result).toEqual({ session: null, error: true });
  });
});
