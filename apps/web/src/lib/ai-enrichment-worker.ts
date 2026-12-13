import { AiGatewayError, enrichCapture } from '@mindloom/ai';
import type { EnrichmentProvider } from '@mindloom/ai';
import type { SupabaseClient } from '@supabase/supabase-js';
import { buildAiAnalysisRow, buildAiFailureRow } from './ai-analysis';
import { buildClassificationPatch } from './ai-classification';
import {
  AI_ENRICHMENT_BATCH_SIZE,
  AI_ENRICHMENT_VISIBILITY_SECONDS,
  enrichDecision,
  isTerminalGatewayCode,
  normalizeAiLocale,
  parseAiEnrichmentJob,
  shouldArchiveAfterRead,
  type AiEnrichmentJob,
} from './ai-enrichment';
import { resolveEnrichmentProviderForUser } from './ai-provider-resolve';
import { combineNodeText, loadNodeMediaText } from './node-media-text';
import { createSupabaseAdminClient } from './supabase/admin';

interface QueueRow {
  msg_id: number;
  read_ct: number;
  message: unknown;
}

interface EnrichmentNodeRow {
  id: string;
  workspace_id: string;
  created_by: string;
  title: string;
  current_content_md: string;
  node_type: string;
  metadata: unknown;
  allow_ai_processing: boolean;
  is_vault: boolean;
}

export type MessageOutcome = 'completed' | 'skipped' | 'failed' | 'retried';

export interface AiEnrichmentBatchResult {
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
  const { error } = await admin.rpc('archive_ai_enrichment_job', {
    p_msg_id: messageId,
  });

  if (error) {
    throw new Error(`AI_QUEUE_ARCHIVE_FAILED: ${error.message}`);
  }
}

async function recordFailure(
  admin: SupabaseClient,
  job: AiEnrichmentJob,
  providerModel: string | undefined,
  errorMessage: string,
): Promise<void> {
  try {
    const { error } = await admin.from('ai_analyses').insert(
      buildAiFailureRow({
        workspaceId: job.workspaceId,
        nodeId: job.nodeId,
        userId: job.requestedBy,
        providerModel,
        errorMessage,
      }),
    );

    if (error) {
      // A failed ledger write must not block the queue; the message is archived.
      return;
    }
  } catch {
    // Best-effort observability only.
  }
}

async function loadNode(
  admin: SupabaseClient,
  job: AiEnrichmentJob,
): Promise<EnrichmentNodeRow | null> {
  const { data, error } = await admin
    .from('mind_nodes')
    .select(
      'id, workspace_id, created_by, title, current_content_md, node_type, metadata, allow_ai_processing, is_vault',
    )
    .eq('id', job.nodeId)
    .eq('workspace_id', job.workspaceId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data as EnrichmentNodeRow;
}

async function hasCompletedAnalysis(
  admin: SupabaseClient,
  job: AiEnrichmentJob,
): Promise<boolean> {
  const { data, error } = await admin
    .from('ai_analyses')
    .select('id')
    .eq('node_id', job.nodeId)
    .eq('analysis_type', 'tier1_enrichment')
    .eq('status', 'completed')
    .limit(1);

  if (error) {
    // On a read error prefer retrying over risking a duplicate paid call.
    throw new Error(`AI_ANALYSIS_LOOKUP_FAILED: ${error.message}`);
  }

  return Array.isArray(data) && data.length > 0;
}

async function loadWorkspaceLocale(
  admin: SupabaseClient,
  workspaceId: string,
): Promise<unknown> {
  const { data } = await admin
    .from('workspaces')
    .select('default_locale')
    .eq('id', workspaceId)
    .maybeSingle();

  if (typeof data === 'object' && data !== null) {
    return (data as { default_locale?: unknown }).default_locale;
  }

  return null;
}

async function processMessage(
  admin: SupabaseClient,
  row: QueueRow,
  providerCache: Map<string, EnrichmentProvider | null>,
): Promise<MessageOutcome> {
  const job = parseAiEnrichmentJob(row.message);

  if (!job) {
    await archiveMessage(admin, row.msg_id);
    return 'skipped';
  }

  if (shouldArchiveAfterRead(row.read_ct)) {
    await recordFailure(admin, job, undefined, 'AI_MAX_ATTEMPTS');
    await archiveMessage(admin, row.msg_id);
    return 'failed';
  }

  const node = await loadNode(admin, job);

  if (!node) {
    await archiveMessage(admin, row.msg_id);
    return 'skipped';
  }

  const contentForAi = combineNodeText(node.current_content_md, [
    await loadNodeMediaText(admin, job.nodeId),
  ]);

  const decision = enrichDecision({
    isVault: node.is_vault,
    allowAiProcessing: node.allow_ai_processing,
    contentMd: contentForAi,
    hasCompletedAnalysis: await hasCompletedAnalysis(admin, job),
  });

  if (!decision.process) {
    await archiveMessage(admin, row.msg_id);
    return 'skipped';
  }

  let provider = providerCache.get(node.created_by);
  if (provider === undefined) {
    provider = await resolveEnrichmentProviderForUser(admin, node.created_by);
    providerCache.set(node.created_by, provider);
  }

  if (!provider) {
    await recordFailure(admin, job, undefined, 'AI_PROVIDER_NOT_CONFIGURED');
    await archiveMessage(admin, row.msg_id);
    return 'failed';
  }

  try {
    const result = await enrichCapture(
      {
        text: contentForAi,
        locale: normalizeAiLocale(await loadWorkspaceLocale(admin, job.workspaceId)),
        privacy: {
          allowAiProcessing: node.allow_ai_processing,
          isVault: node.is_vault,
        },
        existingTitle: node.title,
      },
      provider,
    );

    const { error } = await admin.from('ai_analyses').insert(
      buildAiAnalysisRow({
        workspaceId: job.workspaceId,
        nodeId: job.nodeId,
        userId: job.requestedBy ?? node.created_by,
        result,
      }),
    );

    if (error) {
      // Leave the message invisible until the visibility timeout so the ledger
      // can be written on the next delivery.
      return 'retried';
    }

    // Otomatik kategorileştirme: node_type ve metadata.ai güncellenir; başlık
    // kullanıcı onaylı versiyon akışında kalır.
    await admin
      .from('mind_nodes')
      .update(
        buildClassificationPatch({
          currentNodeType: node.node_type,
          currentTitle: node.title,
          metadata: node.metadata,
          enrichment: result.enrichment,
          provider: result.provider,
          model: result.model,
          appliedAt: new Date(),
        }),
      )
      .eq('id', job.nodeId)
      .eq('workspace_id', job.workspaceId);

    await archiveMessage(admin, row.msg_id);
    return 'completed';
  } catch (error) {
    if (error instanceof AiGatewayError && isTerminalGatewayCode(error.code)) {
      await recordFailure(admin, job, provider.model, error.code);
      await archiveMessage(admin, row.msg_id);
      return 'failed';
    }

    // Provider or network failures are retried by the visibility timeout.
    return 'retried';
  }
}

/**
 * Drains a small batch of the `ai_enrichment` pgmq queue with the server-only
 * service role client. Runs after a capture response or from the worker route.
 */
export async function processAiEnrichmentBatch(
  limit: number = AI_ENRICHMENT_BATCH_SIZE,
): Promise<AiEnrichmentBatchResult> {
  const admin = createSupabaseAdminClient();
  const batchSize = Math.max(1, Math.min(Math.floor(limit), MAX_QUEUE_BATCH));

  const { data, error } = await admin.rpc('read_ai_enrichment_jobs', {
    p_vt: AI_ENRICHMENT_VISIBILITY_SECONDS,
    p_qty: batchSize,
  });

  if (error) {
    throw new Error(`AI_QUEUE_READ_FAILED: ${error.message}`);
  }

  const rows: QueueRow[] = Array.isArray(data) ? data.filter(isQueueRow) : [];
  const result: AiEnrichmentBatchResult = {
    claimed: rows.length,
    completed: 0,
    skipped: 0,
    failed: 0,
    retried: 0,
  };

  if (rows.length === 0) {
    return result;
  }

  const providerCache = new Map<string, EnrichmentProvider | null>();

  for (const row of rows) {
    try {
      const outcome = await processMessage(admin, row, providerCache);
      result[outcome] += 1;
    } catch {
      // A queue read/archive failure must not stop the remaining messages.
      result.retried += 1;
    }
  }

  return result;
}
