import { AiGatewayError, mediaKindForMimeType, processMedia } from '@mindloom/ai';
import type { MediaProvider } from '@mindloom/ai';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  MEDIA_PROCESSING_BATCH_SIZE,
  MEDIA_PROCESSING_MAX_ATTEMPTS,
  MEDIA_PROCESSING_VISIBILITY_SECONDS,
  analysisTypeForKind,
  isTerminalMediaErrorCode,
  mediaProcessingDecision,
  parseMediaProcessingJob,
  shouldArchiveMediaAfterRead,
  timelineTextField,
  type MediaJobKind,
  type MediaProcessingJob,
} from './media-processing';
import { resolveMediaProviderForUser } from './ai-provider-resolve';
import { createSupabaseAdminClient } from './supabase/admin';
import { normalizeAiLocale } from './ai-enrichment';

interface QueueRow {
  msg_id: number;
  read_ct: number;
  message: unknown;
}

interface MediaNodeRow {
  id: string;
  workspace_id: string;
  created_by: string;
  allow_ai_processing: boolean;
  is_vault: boolean;
}

interface TimelineRow {
  id: string;
  transcript_text: string | null;
  ocr_text: string | null;
}

export type MediaMessageOutcome = 'completed' | 'skipped' | 'failed' | 'retried';

export interface MediaProcessingBatchResult {
  claimed: number;
  completed: number;
  skipped: number;
  failed: number;
  retried: number;
}

const MAX_QUEUE_BATCH = 10;

function isQueueRow(value: unknown): value is QueueRow {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const row = value as Record<string, unknown>;
  return typeof row.msg_id === 'number' && typeof row.read_ct === 'number';
}

async function archiveMessage(admin: SupabaseClient, messageId: number): Promise<void> {
  const { error } = await admin.rpc('archive_media_processing_job', { p_msg_id: messageId });

  if (error) {
    throw new Error(`MEDIA_QUEUE_ARCHIVE_FAILED: ${error.message}`);
  }
}

async function recordFailure(
  admin: SupabaseClient,
  job: MediaProcessingJob,
  providerModel: string | undefined,
  errorMessage: string,
): Promise<void> {
  const kind: MediaJobKind = mediaKindForMimeType(job.mimeType) ?? 'transcribe';

  try {
    await admin.from('ai_analyses').insert({
      workspace_id: job.workspaceId,
      node_id: job.nodeId,
      requested_by: job.requestedBy,
      analysis_type: analysisTypeForKind(kind),
      status: 'failed',
      provider_model: providerModel?.trim() || 'pending_worker',
      billing_source: 'platform_credit',
      prompt_tokens: 0,
      completion_tokens: 0,
      estimated_cost_usd: 0,
      result_markdown: null,
      result_structured: { attachment_id: job.attachmentId },
      error_message: errorMessage.slice(0, 500),
      completed_at: new Date().toISOString(),
    });
  } catch {
    // Gözlemlenebilirlik en iyi çaba; kuyruk akışını engellemez.
  }
}

async function loadNode(
  admin: SupabaseClient,
  job: MediaProcessingJob,
): Promise<MediaNodeRow | null> {
  const { data, error } = await admin
    .from('mind_nodes')
    .select('id, workspace_id, created_by, allow_ai_processing, is_vault')
    .eq('id', job.nodeId)
    .eq('workspace_id', job.workspaceId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data as MediaNodeRow;
}

async function loadTimelineEntry(
  admin: SupabaseClient,
  job: MediaProcessingJob,
): Promise<TimelineRow | null> {
  const { data, error } = await admin
    .from('timeline_entries')
    .select('id, transcript_text, ocr_text')
    .eq('id', job.timelineEntryId)
    .eq('node_id', job.nodeId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data as TimelineRow;
}

async function loadWorkspaceLocale(admin: SupabaseClient, workspaceId: string): Promise<unknown> {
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
  providerCache: Map<string, MediaProvider | null>,
): Promise<MediaMessageOutcome> {
  const job = parseMediaProcessingJob(row.message);

  if (!job) {
    await archiveMessage(admin, row.msg_id);
    return 'skipped';
  }

  const kind = mediaKindForMimeType(job.mimeType);

  if (shouldArchiveMediaAfterRead(row.read_ct)) {
    await recordFailure(admin, job, undefined, 'MEDIA_MAX_ATTEMPTS');
    await archiveMessage(admin, row.msg_id);
    return 'failed';
  }

  const [node, timelineEntry] = await Promise.all([
    loadNode(admin, job),
    loadTimelineEntry(admin, job),
  ]);

  if (!node || !timelineEntry || kind === null) {
    await archiveMessage(admin, row.msg_id);
    return 'skipped';
  }

  const alreadyProcessed =
    kind === 'transcribe'
      ? (timelineEntry.transcript_text?.trim().length ?? 0) > 0
      : (timelineEntry.ocr_text?.trim().length ?? 0) > 0;

  const decision = mediaProcessingDecision({
    isVault: node.is_vault,
    allowAiProcessing: node.allow_ai_processing,
    alreadyProcessed,
  });

  if (!decision.process) {
    await archiveMessage(admin, row.msg_id);
    return 'skipped';
  }

  let provider = providerCache.get(node.created_by);
  if (provider === undefined) {
    provider = await resolveMediaProviderForUser(admin, node.created_by);
    providerCache.set(node.created_by, provider);
  }

  if (!provider) {
    await recordFailure(admin, job, undefined, 'MEDIA_PROVIDER_NOT_CONFIGURED');
    await archiveMessage(admin, row.msg_id);
    return 'failed';
  }

  const { data: file, error: downloadError } = await admin.storage
    .from(job.bucketId)
    .download(job.storagePath);

  if (downloadError || !file) {
    // Depolama geçici olarak erişilemez olabilir; visibility timeout ile yeniden dene.
    return 'retried';
  }

  const bytes = await file.arrayBuffer();

  try {
    const result = await processMedia(
      {
        kind,
        data: bytes,
        mimeType: job.mimeType,
        locale: normalizeAiLocale(await loadWorkspaceLocale(admin, job.workspaceId)),
        privacy: {
          allowAiProcessing: node.allow_ai_processing,
          isVault: node.is_vault,
        },
        fileName: job.storagePath.split('/').pop(),
      },
      provider,
    );

    const textField = timelineTextField(kind);
    const { error: updateError } = await admin
      .from('timeline_entries')
      .update({ [textField]: result.text })
      .eq('id', job.timelineEntryId)
      .eq('node_id', job.nodeId);

    if (updateError) {
      return 'retried';
    }

    // Transkript/OCR yazıldı; düğümün YZ ve embedding işlerini yenile.
    const { error: enqueueError } = await admin.rpc('enqueue_node_processing', {
      p_node_id: job.nodeId,
    });

    if (enqueueError) {
      return 'retried';
    }

    const { error: ledgerError } = await admin.from('ai_analyses').insert({
      workspace_id: job.workspaceId,
      node_id: job.nodeId,
      requested_by: job.requestedBy ?? node.created_by,
      analysis_type: analysisTypeForKind(kind),
      status: 'completed',
      provider_model: result.model,
      billing_source: result.billingSource,
      prompt_tokens: 0,
      completion_tokens: 0,
      estimated_cost_usd: 0,
      result_markdown: result.text.slice(0, 4000),
      result_structured: {
        attachment_id: job.attachmentId,
        timeline_entry_id: job.timelineEntryId,
        kind: result.kind,
        language: result.language,
        byte_length: result.byteLength,
      },
      completed_at: new Date().toISOString(),
    });

    if (ledgerError) {
      return 'retried';
    }

    await archiveMessage(admin, row.msg_id);
    return 'completed';
  } catch (error) {
    if (error instanceof AiGatewayError && isTerminalMediaErrorCode(error.code)) {
      await recordFailure(admin, job, provider.model, error.code);
      await archiveMessage(admin, row.msg_id);
      return 'failed';
    }

    return 'retried';
  }
}

/**
 * `media_processing` pgmq kuyruğunu service role ile boşaltır. Ses kayıtlarını
 * metne, görselleri aranabilir metne çevirir ve maliyet defterine yazar.
 */
export async function processMediaProcessingBatch(
  limit: number = MEDIA_PROCESSING_BATCH_SIZE,
): Promise<MediaProcessingBatchResult> {
  const admin = createSupabaseAdminClient();
  const batchSize = Math.max(1, Math.min(Math.floor(limit), MAX_QUEUE_BATCH));

  const { data, error } = await admin.rpc('read_media_processing_jobs', {
    p_vt: MEDIA_PROCESSING_VISIBILITY_SECONDS,
    p_qty: batchSize,
  });

  if (error) {
    throw new Error(`MEDIA_QUEUE_READ_FAILED: ${error.message}`);
  }

  const rows: QueueRow[] = Array.isArray(data) ? data.filter(isQueueRow) : [];
  const result: MediaProcessingBatchResult = {
    claimed: rows.length,
    completed: 0,
    skipped: 0,
    failed: 0,
    retried: 0,
  };

  if (rows.length === 0) {
    return result;
  }

  const providerCache = new Map<string, MediaProvider | null>();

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

export { MEDIA_PROCESSING_MAX_ATTEMPTS };
