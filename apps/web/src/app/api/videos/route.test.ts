import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const h = vi.hoisted(() => ({
  createSupabaseServerClient: vi.fn(),
  uploadedBytes: 0,
}));

vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('../../../lib/supabase/server', () => ({
  createSupabaseServerClient: h.createSupabaseServerClient,
}));

import { POST } from './route';

async function consume(stream: ReadableStream<Uint8Array>): Promise<number> {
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
      h.uploadedBytes = await consume(body);
    }
    return { data: { path: 'stored' }, error: null };
  });
  const remove = vi.fn(async () => ({ data: [], error: null }));
  const rpc = vi.fn(async () => ({
    data: { timeline_entry_id: 'timeline-video', attachment_id: 'attachment-video' },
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
    rpcMock: rpc,
  };
}

function videoRequest(body: BodyInit | null, headers: Record<string, string> = {}) {
  return new NextRequest(
    'http://localhost/api/videos?nodeId=11111111-1111-4111-8111-111111111111&fileName=clip.mp4',
    {
      method: 'POST',
      headers: { 'content-type': 'video/mp4', ...headers },
      body,
    },
  );
}

describe('POST /api/videos raw streaming upload', () => {
  beforeEach(() => {
    h.uploadedBytes = 0;
    h.createSupabaseServerClient.mockReset();
  });

  it('streams video bytes into storage and records their real length', async () => {
    const supabase = createSupabaseMock();
    h.createSupabaseServerClient.mockResolvedValue(supabase);

    const response = await POST(videoRequest(new TextEncoder().encode('video-stream-data')));

    expect(response.status).toBe(200);
    expect(h.uploadedBytes).toBe(17);
    expect(supabase.upload).toHaveBeenCalledWith(
      expect.stringMatching(/^ws-1\/node-1\/.+\.mp4$/),
      expect.any(ReadableStream),
      expect.objectContaining({ upsert: false, duplex: 'half' }),
    );
    expect(supabase.rpcMock).toHaveBeenCalledWith(
      'create_attachment_capture',
      expect.objectContaining({ p_kind: 'video', p_file_size_bytes: 17 }),
    );
  });

  it('rejects a declared oversized video before reading it', async () => {
    const supabase = createSupabaseMock();
    h.createSupabaseServerClient.mockResolvedValue(supabase);

    const response = await POST(
      videoRequest(new TextEncoder().encode('tiny'), {
        'content-length': String(51 * 1024 * 1024),
      }),
    );

    expect(response.status).toBe(413);
    expect(await response.json()).toEqual({ error: 'VIDEO_TOO_LARGE' });
    expect(supabase.upload).not.toHaveBeenCalled();
  });
});
