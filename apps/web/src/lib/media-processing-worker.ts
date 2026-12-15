import { AiGatewayError, mediaKindForMimeType, processMedia } from '@mindloom/ai';
import type { MediaProvider } from '@mindloom/ai';
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  DocumentExtractionError,
  MAX_OCR_PAGES,
  documentKindForMime,
  extractDocumentText,
  normalizeExtractedText,
  renderPdfPageImages,
  truncateExtractedText,
} from './document-extraction';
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
  type MediaProcessingJob,
} from './media-processing';
import { resolveMediaProviderForUser } from './ai-provider-resolve';
import { createSupabaseAdminClient } from './supabase/admin';
import { normalizeAiLocale } from './ai-enrichment';
import {
  VideoExtractionError,
  extractAudioFromVideo,
  isVideoMimeType,
} from './video-transcription';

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
  extracted_text: string | null;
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
  const mediaKind = mediaKindForMimeType(job.mimeType);
  const documentKind = documentKindForMime(job.mimeType, job.originalFileName ?? job.storagePath);
  const analysisType = mediaKind
    ? analysisTypeForKind(mediaKind)
    : documentKind
      ? 'document_extraction'
      : 'media_transcription';

  try {
    await admin.from('ai_analyses').insert({
      workspace_id: job.workspaceId,
      node_id: job.nodeId,
      requested_by: job.requestedBy,
      analysis_type: analysisType,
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
    .select('id, transcript_text, ocr_text, extracted_text')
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

  const mediaKind = mediaKindForMimeType(job.mimeType);
  const documentKind = documentKindForMime(job.mimeType, job.originalFileName ?? job.storagePath);

  if (!mediaKind && !documentKind) {
    await archiveMessage(admin, row.msg_id);
    return 'skipped';
  }

  if (shouldArchiveMediaAfterRead(row.read_ct)) {
    await recordFailure(admin, job, undefined, 'MEDIA_MAX_ATTEMPTS');
    await archiveMessage(admin, row.msg_id);
    return 'failed';
  }

  const [node, timelineEntry] = await Promise.all([
    loadNode(admin, job),
    loadTimelineEntry(admin, job),
  ]);

  if (!node || !timelineEntry) {
    await archiveMessage(admin, row.msg_id);
    return 'skipped';
  }

  const alreadyProcessed = mediaKind
    ? mediaKind === 'transcribe'
      ? (timelineEntry.transcript_text?.trim().length ?? 0) > 0
      : (timelineEntry.ocr_text?.trim().length ?? 0) > 0
    : (timelineEntry.extracted_text?.trim().length ?? 0) > 0;

  const decision = mediaProcessingDecision({
    isVault: node.is_vault,
    allowAiProcessing: node.allow_ai_processing,
    alreadyProcessed,
  });

  if (!decision.process) {
    await archiveMessage(admin, row.msg_id);
    return 'skipped';
  }

  const { data: file, error: downloadError } = await admin.storage
    .from(job.bucketId)
    .download(job.storagePath);

  if (downloadError || !file) {
    // Depolama geçici olarak erişilemez olabilir; visibility timeout ile yeniden dene.
    return 'retried';
  }

  const arrayBuffer = await file.arrayBuffer();

  if (!mediaKind) {
    let providerModel = 'local-document-parser';
    let billingSource: 'platform_credit' | 'user_byok' = 'platform_credit';
    // PDF parserı girdiyi worker'a devrederken ArrayBuffer'ı detach edebilir;
    // OCR için okunacak sağlam bir kopya tutulur.
    const documentBytes = new Uint8Array(arrayBuffer).slice();

    try {
      const extracted = await extractDocumentText(documentBytes.slice(), {
        mimeType: job.mimeType,
        fileName: job.originalFileName ?? job.storagePath.split('/').pop(),
      });

      let text = extracted.text;
      let analysisType: 'document_extraction' | 'document_ocr' = 'document_extraction';
      let ocrPages = 0;

      if (extracted.needsOcr) {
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

        const pageImages = await renderPdfPageImages(
          documentBytes.slice(),
          MAX_OCR_PAGES,
        );

        if (pageImages.length === 0) {
          await recordFailure(admin, job, provider.model, 'EMPTY_DOCUMENT');
          await archiveMessage(admin, row.msg_id);
          return 'failed';
        }

        const locale = normalizeAiLocale(await loadWorkspaceLocale(admin, job.workspaceId));
        const ocrTexts: string[] = [];

        for (const pageImage of pageImages) {
          const result = await processMedia(
            {
              kind: 'ocr',
              data: pageImage.slice().buffer as ArrayBuffer,
              mimeType: 'image/png',
              locale,
              privacy: {
                allowAiProcessing: node.allow_ai_processing,
                isVault: node.is_vault,
              },
              fileName: `page-${ocrPages + 1}.png`,
            },
            provider,
          );

          if (result.text.trim()) {
            ocrTexts.push(result.text.trim());
          }
          ocrPages += 1;
          providerModel = result.model;
          billingSource = result.billingSource;
        }

        text = truncateExtractedText(normalizeExtractedText(ocrTexts.join('\n\n')));
        analysisType = 'document_ocr';
      }

      if (!text) {
        await recordFailure(admin, job, providerModel, 'EMPTY_DOCUMENT');
        await archiveMessage(admin, row.msg_id);
        return 'failed';
      }

      const { error: updateError } = await admin
        .from('timeline_entries')
        .update({ extracted_text: text })
        .eq('id', job.timelineEntryId)
        .eq('node_id', job.nodeId);

      if (updateError) {
        return 'retried';
      }

      if (extracted.pageCount !== null) {
        await admin
          .from('attachments')
          .update({ page_count: extracted.pageCount })
          .eq('id', job.attachmentId);
      }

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
        analysis_type: analysisType,
        status: 'completed',
        provider_model: providerModel,
        billing_source: billingSource,
        prompt_tokens: 0,
        completion_tokens: 0,
        estimated_cost_usd: 0,
        result_markdown: text.slice(0, 4000),
        result_structured: {
          attachment_id: job.attachmentId,
          timeline_entry_id: job.timelineEntryId,
          kind: extracted.kind,
          page_count: extracted.pageCount,
          ocr_pages: ocrPages,
          char_count: text.length,
        },
        completed_at: new Date().toISOString(),
      });

      if (ledgerError) {
        return 'retried';
      }

      await archiveMessage(admin, row.msg_id);
      return 'completed';
    } catch (error) {
      if (error instanceof DocumentExtractionError) {
        if (error.code === 'CONVERSION_FAILED') {
          return 'retried';
        }
        await recordFailure(admin, job, providerModel, error.code);
        await archiveMessage(admin, row.msg_id);
        return 'failed';
      }

      if (error instanceof AiGatewayError && isTerminalMediaErrorCode(error.code)) {
        await recordFailure(admin, job, providerModel, error.code);
        await archiveMessage(admin, row.msg_id);
        return 'failed';
      }

      return 'retried';
    }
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

  try {
    const isVideo = isVideoMimeType(job.mimeType);
    let mediaData = arrayBuffer;
    let mediaMimeType = job.mimeType;
    let mediaFileName = job.storagePath.split('/').pop();
    let videoByteLength: number | null = null;

    if (isVideo) {
      const extracted = await extractAudioFromVideo(new Uint8Array(arrayBuffer));
      mediaData = extracted.data;
      mediaMimeType = extracted.mimeType;
      mediaFileName = extracted.fileName;
      videoByteLength = arrayBuffer.byteLength;
    }

    const result = await processMedia(
      {
        kind: mediaKind,
        data: mediaData,
        mimeType: mediaMimeType,
        locale: normalizeAiLocale(await loadWorkspaceLocale(admin, job.workspaceId)),
        privacy: {
          allowAiProcessing: node.allow_ai_processing,
          isVault: node.is_vault,
        },
        fileName: mediaFileName,
      },
      provider,
    );

    const textField = timelineTextField(mediaKind);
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
      analysis_type: analysisTypeForKind(mediaKind),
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
        source_mime_type: job.mimeType,
        ...(videoByteLength !== null
          ? {
              video_byte_length: videoByteLength,
              audio_mime_type: mediaMimeType,
            }
          : {}),
      },
      completed_at: new Date().toISOString(),
    });

    if (ledgerError) {
      return 'retried';
    }

    await archiveMessage(admin, row.msg_id);
    return 'completed';
  } catch (error) {
    if (error instanceof VideoExtractionError) {
      if (error.code === 'AUDIO_EXTRACTION_FAILED') {
        return 'retried';
      }
      await recordFailure(admin, job, provider.model, error.code);
      await archiveMessage(admin, row.msg_id);
      return 'failed';
    }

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
