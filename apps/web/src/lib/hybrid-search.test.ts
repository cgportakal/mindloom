import { describe, expect, it, vi } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { HYBRID_SEARCH_LIMIT, searchHybridIdeas } from './hybrid-search';

const vector = Array.from({ length: 1536 }, (_, index) => (index === 0 ? 1 : 0));

function rpcClient(rpc: ReturnType<typeof vi.fn>): SupabaseClient {
  return { rpc } as unknown as SupabaseClient;
}

describe('searchHybridIdeas', () => {
  it('embeds the query and calls the hybrid search RPC', async () => {
    const rpc = vi.fn(async () => ({ data: [{ id: 'idea-1' }], error: null }));
    const embed = vi.fn(async () => [vector]);

    const rows = await searchHybridIdeas({
      supabase: rpcClient(rpc),
      query: '  kahve dükkanı  ',
      stage: 'seed',
      embeddingProvider: { embed },
    });

    expect(rows).toEqual([{ id: 'idea-1' }]);
    expect(embed).toHaveBeenCalledWith(['kahve dükkanı']);
    expect(rpc).toHaveBeenCalledWith('hybrid_search_nodes', {
      p_query: 'kahve dükkanı',
      p_query_embedding: expect.any(String),
      p_workspace_id: null,
      p_stage: 'seed',
      p_include_vault: false,
      p_similarity_threshold: 0.65,
      p_match_count: HYBRID_SEARCH_LIMIT,
    });
  });

  it('returns null for empty queries, failures and wrong embeddings', async () => {
    const rpc = vi.fn(async () => ({ data: null, error: { message: 'rpc failed' } }));
    await expect(
      searchHybridIdeas({
        supabase: rpcClient(rpc),
        query: '   ',
        embeddingProvider: { embed: vi.fn() },
      }),
    ).resolves.toBeNull();
    await expect(
      searchHybridIdeas({
        supabase: rpcClient(rpc),
        query: 'kahve',
        embeddingProvider: { embed: vi.fn(async () => [[1, 2, 3]]) },
      }),
    ).resolves.toBeNull();
    await expect(
      searchHybridIdeas({
        supabase: rpcClient(rpc),
        query: 'kahve',
        embeddingProvider: { embed: vi.fn(async () => [vector]) },
      }),
    ).resolves.toBeNull();
    await expect(
      searchHybridIdeas({
        supabase: rpcClient(rpc),
        query: 'kahve',
        embeddingProvider: {
          embed: vi.fn(async () => {
            throw new Error('provider down');
          }),
        },
      }),
    ).resolves.toBeNull();
  });
});
