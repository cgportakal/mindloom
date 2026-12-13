import { EmbeddingError, estimateCostUsd, toPgVector } from '@mindloom/ai';
import type { EmbeddingProvider } from '@mindloom/ai';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  EMBEDDING_BATCH_SIZE,
  EMBEDDING_MATCH_LIMIT,
  EMBEDDING_SIMILARITY_THRESHOLD,
  EMBEDDING_VISIBILITY_SECONDS,
  buildSemanticLinkRows,
  embeddingDecision,
  isTerminalEmbeddingCode,
  parseEmbeddingJob,
  shouldArchiveEmbeddingAfterRead,
  type EmbeddingJob,
  type EmbeddingMatchRow,
} from './embedding-jobs';
import { resolveEmbeddingProviderForUser } from './ai-provider-resolve';
import { combineNodeText, loadNodeMediaText } from './node-media-text';
import { createSupabaseAdminClient } from './supabase/admin';

interface QueueRow {
  msg_id: number;
  read_ct: number;
  message: unknown;
}

interface EmbeddingNodeRow {
  id: string;
  workspace_id: string;
  created_by: string;
  title: string;
  current_content_md: string;
  allow_ai_processing: boolean;
  is_vault: boolean;
}

export type EmbeddingMessageOutcome = 'completed' | 'skipped' | 'failed' | 'retried';

export interface EmbeddingBatchResult {
  claimed: number;
  completed: number;
  skipped: number;
  failed: number;
  retried: number;
}

const MAX_QUEUE_BATCH = 20;

function isQueueRow(value: unknown): value is QueueRow {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const row = value as Record<string, unknown>;
  return typeof row.msg_id === 'number' && typeof row.read_ct === 'number';
}

async function archiveMessage(admin: SupabaseClient, messageId: number): Promise<void> {
  const { error } = await admin.rpc('archive_node_embedding_job', { p_msg_id: messageId });

  if (error) {
    throw new Error(`EMBEDDING_QUEUE_ARCHIVE_FAILED: ${error.message}`);
  }
}

async function loadNode(
  admin: SupabaseClient,
  job: EmbeddingJob,
): Promise<EmbeddingNodeRow | null> {
  const { data, error } = await admin
    .from('mind_nodes')
    .select('id, workspace_id, created_by, title, current_content_md, allow_ai_processing, is_vault')
    .eq('id', job.nodeId)
    .eq('workspace_id', job.workspaceId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data as EmbeddingNodeRow;
}

async function loadExistingHash(
  admin: SupabaseClient,
  nodeId: string,
): Promise<string | null> {
  const { data, error } = await admin
    .from('node_embeddings')
    .select('content_hash')
    .eq('node_id', nodeId)
    .maybeSingle();

  if (error) {
    throw new Error(`EMBEDDING_LOOKUP_FAILED: ${error.message}`);
  }

  return typeof data?.content_hash === 'string' ? data.content_hash : null;
}

async function recordFailure(
  admin: SupabaseClient,
  job: EmbeddingJob,
  providerModel: string | undefined,
  errorMessage: string,
): Promise<void> {
  try {
    await admin.from('ai_analyses').insert({
      workspace_id: job.workspaceId,
      node_id: job.nodeId,
      requested_by: job.requestedBy,
      analysis_type: 'semantic_embedding',
      status: 'failed',
      provider_model: providerModel?.trim() || 'pending_worker',
      billing_source: 'platform_credit',
      prompt_tokens: 0,
      completion_tokens: 0,
      estimated_cost_usd: 0,
      result_markdown: null,
      result_structured: {},
      error_message: errorMessage.slice(0, 500),
      completed_at: new Date().toISOString(),
    });
  } catch {
    // En iyi çaba; kuyruk akışını engellemez.
  }
}

async function recordLedger(
  admin: SupabaseClient,
  job: EmbeddingJob,
  provider: EmbeddingProvider,
  links: number,
  similarityTop: number | null,
  promptTokens: number,
  estimatedCostUsd: number | null,
): Promise<boolean> {
  const { error } = await admin.from('ai_analyses').insert({
    workspace_id: job.workspaceId,
    node_id: job.nodeId,
    requested_by: job.requestedBy,
    analysis_type: 'semantic_embedding',
    status: 'completed',
    provider_model: provider.model,
    billing_source: provider.billingSource,
    prompt_tokens: promptTokens,
    completion_tokens: 0,
    estimated_cost_usd: estimatedCostUsd ?? 0,
    result_markdown: null,
    result_structured: {
      dimension: provider.dimension,
      links_created: links,
      top_similarity: similarityTop,
    },
    completed_at: new Date().toISOString(),
  });

  return !error;
}

async function processMessage(
  admin: SupabaseClient,
  row: QueueRow,
  providerCache: Map<string, EmbeddingProvider | null>,
): Promise<EmbeddingMessageOutcome> {
  const job = parseEmbeddingJob(row.message);

  if (!job) {
    await archiveMessage(admin, row.msg_id);
    return 'skipped';
  }

  if (shouldArchiveEmbeddingAfterRead(row.read_ct)) {
    await recordFailure(admin, job, undefined, 'EMBEDDING_MAX_ATTEMPTS');
    await archiveMessage(admin, row.msg_id);
    return 'failed';
  }

  const node = await loadNode(admin, job);
  if (!node) {
    await archiveMessage(admin, row.msg_id);
    return 'skipped';
  }

  const decision = embeddingDecision(
    {
      isVault: node.is_vault,
      allowAiProcessing: node.allow_ai_processing,
      contentMd: combineNodeText(node.current_content_md, [
        await loadNodeMediaText(admin, job.nodeId),
      ]),
      title: node.title ?? '',
    },
    await loadExistingHash(admin, job.nodeId),
  );

  if (!decision.process) {
    await archiveMessage(admin, row.msg_id);
    return 'skipped';
  }

  let provider = providerCache.get(node.created_by);
  if (provider === undefined) {
    provider = await resolveEmbeddingProviderForUser(admin, node.created_by);
    providerCache.set(node.created_by, provider);
  }

  if (!provider) {
    await recordFailure(admin, job, undefined, 'EMBEDDING_PROVIDER_NOT_CONFIGURED');
    await archiveMessage(admin, row.msg_id);
    return 'failed';
  }

  let vector: number[];
  try {
    const [embedded] = await provider.embed([decision.sourceText]);
    vector = embedded;
  } catch (error) {
    const code = error instanceof EmbeddingError ? error.code : 'EMBEDDING_FAILED';
    if (isTerminalEmbeddingCode(code)) {
      await recordFailure(admin, job, provider.model, code);
      await archiveMessage(admin, row.msg_id);
      return 'failed';
    }
    return 'retried';
  }

  const { error: upsertError } = await admin.from('node_embeddings').upsert(
    {
      node_id: job.nodeId,
      workspace_id: job.workspaceId,
      embedding_model: provider.model,
      content_hash: decision.contentHash,
      embedding: toPgVector(vector),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'node_id' },
  );

  if (upsertError) {
    return 'retried';
  }

  const { data: matches, error: matchError } = await admin.rpc('match_related_nodes', {
    p_workspace_id: job.workspaceId,
    p_query_embedding: toPgVector(vector),
    p_exclude_node_id: job.nodeId,
    p_include_vault: false,
    p_similarity_threshold: EMBEDDING_SIMILARITY_THRESHOLD,
    p_match_count: EMBEDDING_MATCH_LIMIT,
  });

  if (matchError) {
    return 'retried';
  }

  const matchRows: EmbeddingMatchRow[] = Array.isArray(matches)
    ? matches
        .filter(
          (item): item is { node_id: string; similarity: number } =>
            typeof item === 'object' &&
            item !== null &&
            typeof (item as { node_id?: unknown }).node_id === 'string' &&
            typeof (item as { similarity?: unknown }).similarity === 'number',
        )
        .map((item) => ({ node_id: item.node_id, similarity: item.similarity }))
    : [];

  const links = buildSemanticLinkRows({
    workspaceId: job.workspaceId,
    sourceNodeId: job.nodeId,
    matches: matchRows,
  });

  if (links.length > 0) {
    // Otomatik bağlar birikimlidir; aynı hedef tekrar eklenmez.
    const { error: linkError } = await admin
      .from('node_links')
      .upsert(links, { onConflict: 'source_node_id,target_node_id,link_type', ignoreDuplicates: true });

    if (linkError) {
      return 'retried';
    }
  }

  if (
    !(await recordLedger(
      admin,
      job,
      provider,
      links.length,
      links[0]?.similarity_score ?? null,
      Math.max(1, Math.ceil(decision.sourceText.length / 4)),
      estimateCostUsd(provider.model, {
        promptTokens: Math.max(1, Math.ceil(decision.sourceText.length / 4)),
        completionTokens: 0,
      }),
    ))
  ) {
    return 'retried';
  }

  await archiveMessage(admin, row.msg_id);
  return 'completed';
}

/**
 * `node_embeddings` pgmq kuyruğunu boşaltır: düğüm metnini gömerek
 * `node_embeddings` tablosunu günceller ve `node_links` anlamsal bağlarını kurar.
 */
export async function processEmbeddingBatch(
  limit: number = EMBEDDING_BATCH_SIZE,
): Promise<EmbeddingBatchResult> {
  const admin = createSupabaseAdminClient();
  const batchSize = Math.max(1, Math.min(Math.floor(limit), MAX_QUEUE_BATCH));

  const { data, error } = await admin.rpc('read_node_embedding_jobs', {
    p_vt: EMBEDDING_VISIBILITY_SECONDS,
    p_qty: batchSize,
  });

  if (error) {
    throw new Error(`EMBEDDING_QUEUE_READ_FAILED: ${error.message}`);
  }

  const rows: QueueRow[] = Array.isArray(data) ? data.filter(isQueueRow) : [];
  const result: EmbeddingBatchResult = {
    claimed: rows.length,
    completed: 0,
    skipped: 0,
    failed: 0,
    retried: 0,
  };

  if (rows.length === 0) {
    return result;
  }

  const providerCache = new Map<string, EmbeddingProvider | null>();

  for (const row of rows) {
    try {
      const outcome = await processMessage(admin, row, providerCache);
      result[outcome] += 1;
    } catch {
      result.retried += 1;
    }
  }

  return result;
}
