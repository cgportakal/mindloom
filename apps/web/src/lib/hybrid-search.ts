import { toPgVector, type EmbeddingProvider } from '@mindloom/ai';
import type { SupabaseClient } from '@supabase/supabase-js';
import { resolveEmbeddingProvider } from './embedding-provider';

export const HYBRID_SEARCH_LIMIT = 50;
export const HYBRID_SEARCH_SIMILARITY_THRESHOLD = 0.65;
const EMBEDDING_DIMENSION = 1536;

export interface HybridSearchRow {
  id: string;
  title: string;
  current_content_md: string;
  stage: string;
  created_at: string;
}

export interface HybridSearchParams {
  supabase: SupabaseClient;
  query: string;
  stage?: string | null;
  limit?: number;
  embeddingProvider?: Pick<EmbeddingProvider, 'embed'>;
}

export async function searchHybridIdeas({
  supabase,
  query,
  stage,
  limit = HYBRID_SEARCH_LIMIT,
  embeddingProvider,
}: HybridSearchParams): Promise<HybridSearchRow[] | null> {
  const cleanQuery = query.trim();
  if (!cleanQuery) {
    return null;
  }

  try {
    const provider = embeddingProvider ?? resolveEmbeddingProvider();
    const [vector] = await provider.embed([cleanQuery]);
    if (!Array.isArray(vector) || vector.length !== EMBEDDING_DIMENSION) {
      return null;
    }

    const { data, error } = await supabase.rpc('hybrid_search_nodes', {
      p_query: cleanQuery,
      p_query_embedding: toPgVector(vector),
      p_workspace_id: null,
      p_stage: stage ?? null,
      p_include_vault: false,
      p_similarity_threshold: HYBRID_SEARCH_SIMILARITY_THRESHOLD,
      p_match_count: limit,
    });

    if (error || !Array.isArray(data)) {
      return null;
    }

    return data as HybridSearchRow[];
  } catch {
    return null;
  }
}
