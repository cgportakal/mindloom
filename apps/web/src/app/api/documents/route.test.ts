import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const h = vi.hoisted(() => ({
  createSupabaseServerClient: vi.fn(),
  uploadBodies: [] as Array<{ bytes: number; isStream: boolean }>,
}));

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('../../../lib/supabase/server', () => ({
  createSupabaseServerClient: h.createSupabaseServerClient,
}));

import { POST } from './route';

async function consumeStream(stream: ReadableStream<Uint8Array>): Promise<number> {
  const reader = stream.getReader();
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) {
      return total;
    }
    total += value?.byteLength ?? 0;
  }
}

function createSupabaseMock() {
  const upload = vi.fn(async (_path: string, body: unknown) => {
    if (body instanceof ReadableStream) {
      const bytes = await consumeStream(body);
      h.uploadBodies.push({ bytes, isStream: true });
    } else {
      h.uploadBodies.push({ bytes: 0, isStream: false });
    }
    return { data: { path: 'stored' }, error: null };
  });
  const remove = vi.fn(async () => ({ data: [], error: null }));
  const rpc = vi.fn(async () => ({
    data: { timeline_entry_id: 'timeline-1', attachment_id: 'attachment-1' },
    error: null,
  }));
  const maybeSingle = vi.fn(async () => ({ data: { id: 'node-1', workspace_id: 'ws-1' }, error: null }));
  const secondEq = vi.fn(() => ({ maybeSingle }));
  const firstEq = vi.fn(() => ({ eq: secondEq }));
  const select = vi.fn(() => ({ eq: firstEq }));

  return {
    auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'user-1' } }, error: null })) },
    from: vi.fn((table: string) => (table === 'mind_nodes' ? { select } : {})),
    storage: { from: vi.fn(() => ({ upload, remove })) },
    rpc,
    upload,
    remove,
    rpcMock: rpc,
  };
}

function request(body: BodyInit | null, headers: Record<string, string> = {}) {
  return new NextRequest('http://localhost/api/documents?nodeId=11111111-1111-4111-8111-111111111111&fileName=test.pdf', {
    method: 'POST',
    headers: { 'content-type': 'application/pdf', ...headers },
    body,
  });
}

describe('POST /api/documents raw streaming upload', () => {
  beforeEach(() => {
    h.uploadBodies = [];
    h.createSupabaseServerClient.mockReset();
  });

  it('streams the request body to storage and records the actual byte count', async () => {
    const supabase = createSupabaseMock();
    h.createSupabaseServerClient.mockResolvedValue(supabase);

    const response = await POST(request(new TextEncoder().encode('pdf-stream-bytes')));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({
      status: 'saved',
      timelineEntryId: 'timeline-1',
      attachmentId: 'attachment-1',
    });
    expect(h.uploadBodies).toEqual([{ bytes: 16, isStream: true }]);
    expect(supabase.upload).toHaveBeenCalledWith(
      expect.stringMatching(/^ws-1\/node-1\/.+\.pdf$/),
      expect.any(ReadableStream),
      expect.objectContaining({ upsert: false, duplex: 'half' }),
    );
    expect(supabase.rpcMock).toHaveBeenCalledWith(
      'create_attachment_capture',
      expect.objectContaining({ p_kind: 'document', p_file_size_bytes: 16 }),
    );
  });

  it('rejects an oversized declared Content-Length before reading the body', async () => {
    const supabase = createSupabaseMock();
    h.createSupabaseServerClient.mockResolvedValue(supabase);

    const response = await POST(
      request(new TextEncoder().encode('tiny'), { 'content-length': String(26 * 1024 * 1024) }),
    );

    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: 'DOCUMENT_TOO_LARGE' });
    expect(supabase.upload).not.toHaveBeenCalled();
  });

  it('rejects unsupported document types before accessing storage', async () => {
    const supabase = createSupabaseMock();
    h.createSupabaseServerClient.mockResolvedValue(supabase);

    const response = await POST(
      new NextRequest(
        'http://localhost/api/documents?nodeId=11111111-1111-4111-8111-111111111111&fileName=script.exe',
        {
          method: 'POST',
          headers: { 'content-type': 'application/octet-stream' },
          body: new TextEncoder().encode('not allowed'),
        },
      ),
    );

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'UNSUPPORTED_DOCUMENT' });
    expect(supabase.upload).not.toHaveBeenCalled();
  });
});
