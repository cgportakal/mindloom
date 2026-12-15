import { describe, expect, it, vi } from 'vitest';
import { checkHealth } from './health';

describe('checkHealth', () => {
  it('returns 200 when the database probe succeeds', async () => {
    const fetchImpl = vi.fn(async (_input: string, _init?: RequestInit) => new Response('[]', { status: 200 }));

    const result = await checkHealth({
      url: 'https://example.supabase.co/',
      publishableKey: 'pk-test',
      fetchImpl,
      now: new Date('2026-12-15T12:00:00.000Z'),
    });

    expect(result.status).toBe(200);
    expect(result.payload).toEqual({
      status: 'ok',
      service: 'mindloom-web',
      checks: { database: 'ok' },
      timestamp: '2026-12-15T12:00:00.000Z',
    });
    expect(fetchImpl).toHaveBeenCalledTimes(1);
    expect(fetchImpl).toHaveBeenCalledWith(
      'https://example.supabase.co/rest/v1/workspaces?select=id&limit=1',
      expect.objectContaining({
        method: 'GET',
        headers: {
          apikey: 'pk-test',
          Authorization: 'Bearer pk-test',
        },
        cache: 'no-store',
      }),
    );
  });

  it('returns 503 when the database probe responds with an error status', async () => {
    const fetchImpl = vi.fn(async (_input: string, _init?: RequestInit) => new Response('down', { status: 500 }));

    const result = await checkHealth({
      url: 'https://example.supabase.co',
      publishableKey: 'pk-test',
      fetchImpl,
    });

    expect(result.status).toBe(503);
    expect(result.payload.status).toBe('degraded');
    expect(result.payload.checks.database).toBe('error');
  });

  it('returns 503 when the database probe throws', async () => {
    const fetchImpl = vi.fn(async (_input: string, _init?: RequestInit): Promise<Response> => {
      throw new Error('network down');
    });

    const result = await checkHealth({
      url: 'https://example.supabase.co',
      publishableKey: 'pk-test',
      fetchImpl,
    });

    expect(result.status).toBe(503);
    expect(result.payload.status).toBe('degraded');
  });

  it('returns 503 without fetching when env is missing', async () => {
    const fetchImpl = vi.fn(async (_input: string, _init?: RequestInit) => new Response('[]', { status: 200 }));

    const result = await checkHealth({ url: '', publishableKey: '', fetchImpl });

    expect(result.status).toBe(503);
    expect(result.payload.checks.database).toBe('error');
    expect(fetchImpl).not.toHaveBeenCalled();
  });
});
