import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const h = vi.hoisted(() => ({
  createSupabaseServerClient: vi.fn(),
}));

vi.mock('../../../lib/ai-enrichment-worker', () => ({
  processAiEnrichmentBatch: vi.fn(async () => undefined),
}));
vi.mock('../../../lib/supabase/server', () => ({
  createSupabaseServerClient: h.createSupabaseServerClient,
}));

import { POST } from './route';

function request(body: string, headers: Record<string, string> = {}) {
  return new NextRequest('http://localhost/api/capture', {
    method: 'POST',
    headers: { 'content-type': 'application/json', host: 'localhost', ...headers },
    body,
  });
}

describe('POST /api/capture security guards', () => {
  beforeEach(() => {
    h.createSupabaseServerClient.mockReset();
  });

  it('rejects cross-origin posts before touching auth', async () => {
    const response = await POST(request('{}', { origin: 'https://evil.example' }));
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: 'CROSS_ORIGIN_FORBIDDEN' });
    expect(h.createSupabaseServerClient).not.toHaveBeenCalled();
  });

  it('authenticates before parsing invalid JSON', async () => {
    h.createSupabaseServerClient.mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: null } })) },
    });
    const response = await POST(request('{invalid', { origin: 'http://localhost' }));
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: 'UNAUTHENTICATED' });
  });

  it('returns 413 for oversized payload after auth', async () => {
    h.createSupabaseServerClient.mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-1' } } })) },
    });
    const response = await POST(
      request(JSON.stringify({ text: 'x'.repeat(70 * 1024) }), { origin: 'http://localhost' }),
    );
    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: 'PAYLOAD_TOO_LARGE' });
  });

  it('returns 400 for malformed JSON after auth', async () => {
    h.createSupabaseServerClient.mockResolvedValue({
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-1' } } })) },
    });
    const response = await POST(request('{bad', { origin: 'http://localhost' }));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'INVALID_JSON' });
  });
});
