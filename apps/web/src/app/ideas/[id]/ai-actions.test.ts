import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  node: null as Record<string, unknown> | null,
  rpcError: null as { message: string } | null,
  updateError: null as { message: string } | null,
  rpc: vi.fn(async () => ({ error: h.rpcError })),
  update: vi.fn(() => ({
    eq: vi.fn(() => ({
      eq: vi.fn(async () => ({ error: h.updateError })),
    })),
  })),
  maybeSingle: vi.fn(async () => ({ data: h.node, error: null })),
}));

vi.mock('server-only', () => ({}));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }));
vi.mock('../../../lib/supabase/server', () => ({
  createSupabaseServerClient: vi.fn(async () => ({
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: { id: 'user-1' } },
      })),
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          eq: vi.fn(() => ({
            maybeSingle: h.maybeSingle,
          })),
        })),
      })),
      update: h.update,
    })),
    rpc: h.rpc,
  })),
}));

import { applyIdeaEnrichment } from './ai-actions';

const cleanNode = {
  id: '11111111-1111-4111-8111-111111111111',
  current_content_md: 'Idea content',
  allow_ai_processing: true,
  is_vault: false,
};

describe('applyIdeaEnrichment', () => {
  beforeEach(() => {
    h.node = cleanNode;
    h.rpcError = null;
    h.updateError = null;
    h.rpc.mockClear();
    h.update.mockClear();
    h.maybeSingle.mockClear();
  });

  it('blocks vault nodes with AI_BLOCKED before writing anything', async () => {
    h.node = { ...cleanNode, is_vault: true };

    const result = await applyIdeaEnrichment(
      cleanNode.id,
      'Safe title',
      ['tag'],
      'tr',
    );

    expect(result).toEqual({ status: 'error', code: 'AI_BLOCKED' });
    expect(h.rpc).not.toHaveBeenCalled();
    expect(h.update).not.toHaveBeenCalled();
  });

  it('blocks nodes with AI processing disabled', async () => {
    h.node = { ...cleanNode, allow_ai_processing: false };

    const result = await applyIdeaEnrichment(cleanNode.id, 'Safe title', [], 'en');

    expect(result).toEqual({ status: 'error', code: 'AI_BLOCKED' });
    expect(h.rpc).not.toHaveBeenCalled();
  });

  it('uses the English change summary for locale en', async () => {
    const result = await applyIdeaEnrichment(cleanNode.id, 'Safe title', ['tag'], 'en');

    expect(result).toEqual({ status: 'success' });
    expect(h.rpc).toHaveBeenCalledWith(
      'commit_node_version',
      expect.objectContaining({ p_change_summary: 'AI enrichment applied' }),
    );
  });

  it('uses the Turkish change summary for locale tr', async () => {
    const result = await applyIdeaEnrichment(cleanNode.id, 'Safe title', ['tag'], 'tr');

    expect(result).toEqual({ status: 'success' });
    expect(h.rpc).toHaveBeenCalledWith(
      'commit_node_version',
      expect.objectContaining({ p_change_summary: 'YZ sentezi uygulandı' }),
    );
  });
});
