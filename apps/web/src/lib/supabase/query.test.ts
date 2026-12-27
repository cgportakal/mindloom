import { describe, expect, it, vi } from 'vitest';
import { ensureSupabaseSuccess, unwrapSupabaseResult } from './query';
import type { ObservabilityContext } from '../observability';

function consoleSpy() {
  return vi.spyOn(console, 'error').mockImplementation(() => undefined);
}

function loggedEvent(spy: ReturnType<typeof consoleSpy>): Record<string, unknown> {
  const raw = spy.mock.calls[0]?.[0];
  expect(typeof raw).toBe('string');
  return JSON.parse(String(raw).replace('[mindloom][observability] ', '')) as Record<string, unknown>;
}

describe('unwrapSupabaseResult', () => {
  it('returns data on success, including a real null result', async () => {
    await expect(
      unwrapSupabaseResult(
        Promise.resolve({ data: { id: 'idea-1' }, error: null }),
        { source: 'web', action: 'ideas.list' },
      ),
    ).resolves.toEqual({ id: 'idea-1' });

    await expect(
      unwrapSupabaseResult(
        Promise.resolve({ data: null, error: null }),
        { source: 'web', action: 'idea.access' },
      ),
    ).resolves.toBeNull();
  });

  it('reports database errors with scrubbed context, throws, and preserves the cause', async () => {
    const spy = consoleSpy();
    const dbError = {
      message: 'permission denied for user@example.com with Bearer secret-token-123',
      code: '42501',
    };
    const context: ObservabilityContext = {
      source: 'web',
      action: 'idea.detail',
      route: '/ideas/123',
      routeType: 'page',
    };

    let thrown: unknown;
    try {
      await unwrapSupabaseResult(Promise.resolve({ data: null, error: dbError }), context);
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(Error);
    const failure = thrown as Error & { cause?: unknown };
    expect(failure.message).toBe('Supabase query failed: idea.detail');
    expect(failure.message).not.toContain('example.com');
    expect(failure.cause).toBe(dbError);

    expect(spy).toHaveBeenCalledTimes(1);
    const event = loggedEvent(spy);
    expect(event.tags).toMatchObject({
      source: 'web',
      action: 'idea.detail',
      route: '/ideas/123',
      route_type: 'page',
    });
    const serialized = JSON.stringify(event);
    expect(serialized).not.toContain('user@example.com');
    expect(serialized).not.toContain('secret-token-123');
    spy.mockRestore();
  });

  it('rejects instead of returning null when the database fails', async () => {
    const spy = consoleSpy();
    await expect(
      unwrapSupabaseResult(
        Promise.resolve({ data: null, error: { message: 'connection refused' } }),
        { source: 'web', action: 'idea.access' },
      ),
    ).rejects.toThrow('Supabase query failed: idea.access');
    spy.mockRestore();
  });
});

describe('ensureSupabaseSuccess', () => {
  it('resolves when a write succeeds', async () => {
    await expect(
      ensureSupabaseSuccess(Promise.resolve({ error: null }), {
        source: 'web',
        action: 'home.reminders.update',
      }),
    ).resolves.toBeUndefined();
  });

  it('reports and throws when a write fails', async () => {
    const spy = consoleSpy();
    await expect(
      ensureSupabaseSuccess(Promise.resolve({ error: { message: 'constraint failed' } }), {
        source: 'web',
        action: 'home.reminders.update',
        route: '/',
      }),
    ).rejects.toThrow('Supabase write failed: home.reminders.update');
    expect(spy).toHaveBeenCalledTimes(1);
    expect(loggedEvent(spy).tags).toMatchObject({
      source: 'web',
      action: 'home.reminders.update',
      route: '/',
    });
    spy.mockRestore();
  });
});
