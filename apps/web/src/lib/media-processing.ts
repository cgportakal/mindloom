import { isUuid } from './ideas';

/** Medya indirme + sağlayıcı çağrısı için tanınan visibility süresi. */
export const MEDIA_PROCESSING_VISIBILITY_SECONDS = 120;

/** Bu sayıdan sonra mesaj arşivlenir; bozuk bir dosya sonsuz dönmez. */
export const MEDIA_PROCESSING_MAX_ATTEMPTS = 3;

/** Her işçi turunda işlenecek iş sayısı (medya indirmeleri ağır). */
export const MEDIA_PROCESSING_BATCH_SIZE = 3;

/** Yalnızca medya ve belge kovaları işlenir; dışa aktarımlar hariç. */
const MEDIA_BUCKETS = new Set([
  'audio-notes',
  'visual-captures',
  'video-captures',
  'documents',
]);

export type MediaJobKind = 'transcribe' | 'ocr';

export interface MediaProcessingJob {
  attachmentId: string;
  workspaceId: string;
  nodeId: string;
  timelineEntryId: string;
  requestedBy: string | null;
  bucketId: string;
  storagePath: string;
  mimeType: string;
  originalFileName: string | null;
}

export interface MediaNodeSnapshot {
  isVault: boolean;
  allowAiProcessing: boolean;
  alreadyProcessed: boolean;
}

export type MediaSkipReason =
  | 'VAULT'
  | 'AI_OPT_OUT'
  | 'UNSUPPORTED_BUCKET'
  | 'ALREADY_PROCESSED';

export type MediaDecision =
  | { process: true }
  | { process: false; reason: MediaSkipReason };

const TERMINAL_MEDIA_CODES = new Set([
  'MEDIA_INPUT_EMPTY',
  'MEDIA_INPUT_TOO_LARGE',
  'MEDIA_UNSUPPORTED_MIME',
  'MEDIA_KIND_MISMATCH',
  'MEDIA_OUTPUT_EMPTY',
  'AI_PROCESSING_BLOCKED_BY_PRIVACY',
]);

/**
 * Kuyruk yükü `attachments` trigger'ı tarafından yazılır. Şekli bozuk veya
 * farklı bir kovaya ait mesajlar işlenmeden arşivlenir.
 */
export function parseMediaProcessingJob(raw: unknown): MediaProcessingJob | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }

  const record = raw as Record<string, unknown>;
  const attachmentId = typeof record.attachment_id === 'string' ? record.attachment_id : undefined;
  const workspaceId = typeof record.workspace_id === 'string' ? record.workspace_id : undefined;
  const nodeId = typeof record.node_id === 'string' ? record.node_id : undefined;
  const timelineEntryId =
    typeof record.timeline_entry_id === 'string' ? record.timeline_entry_id : undefined;
  const requestedBy = typeof record.requested_by === 'string' ? record.requested_by : undefined;
  const bucketId = typeof record.bucket_id === 'string' ? record.bucket_id : undefined;
  const storagePath = typeof record.storage_path === 'string' ? record.storage_path : undefined;
  const mimeType = typeof record.mime_type === 'string' ? record.mime_type : undefined;
  const originalFileName =
    typeof record.original_file_name === 'string' ? record.original_file_name : undefined;

  if (
    !isUuid(attachmentId) ||
    !isUuid(workspaceId) ||
    !isUuid(nodeId) ||
    !isUuid(timelineEntryId) ||
    !bucketId ||
    !MEDIA_BUCKETS.has(bucketId) ||
    !storagePath ||
    !mimeType
  ) {
    return null;
  }

  return {
    attachmentId,
    workspaceId,
    nodeId,
    timelineEntryId,
    requestedBy: isUuid(requestedBy) ? requestedBy : null,
    bucketId,
    storagePath,
    mimeType,
    originalFileName: originalFileName ?? null,
  };
}

/**
 * Mahremiyet ve idempotency kapısı. Tetikleyici Vault/opt-out düğümler için iş
 * üretmez; worker bayraklar sonradan değişebildiği için yeniden doğrular.
 */
export function mediaProcessingDecision(node: MediaNodeSnapshot): MediaDecision {
  if (node.isVault) {
    return { process: false, reason: 'VAULT' };
  }
  if (!node.allowAiProcessing) {
    return { process: false, reason: 'AI_OPT_OUT' };
  }
  if (node.alreadyProcessed) {
    return { process: false, reason: 'ALREADY_PROCESSED' };
  }
  return { process: true };
}

export function isTerminalMediaErrorCode(code: string): boolean {
  return TERMINAL_MEDIA_CODES.has(code);
}

/** `read_ct` 1'den başlar; limit aşıldığında mesaj arşivlenir. */
export function shouldArchiveMediaAfterRead(readCount: number): boolean {
  return readCount >= MEDIA_PROCESSING_MAX_ATTEMPTS;
}

export function timelineTextField(kind: MediaJobKind): 'transcript_text' | 'ocr_text' {
  return kind === 'transcribe' ? 'transcript_text' : 'ocr_text';
}

export function analysisTypeForKind(kind: MediaJobKind): 'media_transcription' | 'media_ocr' {
  return kind === 'transcribe' ? 'media_transcription' : 'media_ocr';
}
