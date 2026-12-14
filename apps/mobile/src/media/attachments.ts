import {
  attachmentDisplayName,
  attachmentFileExtensionLabel,
  attachmentKindFor,
  type AttachmentKind,
} from '@mindloom/shared';

export interface MobileAttachmentRow {
  id: string;
  timeline_entry_id: string | null;
  bucket_id: string;
  storage_path: string;
  mime_type: string;
  file_size_bytes: number;
  duration_seconds: number | null;
  width_px: number | null;
  height_px: number | null;
  original_file_name: string | null;
  page_count: number | null;
  created_at: string;
}

export interface MobileAttachment {
  id: string;
  timelineEntryId: string | null;
  bucketId: string;
  mimeType: string;
  fileSizeBytes: number;
  durationSeconds: number | null;
  widthPx: number | null;
  heightPx: number | null;
  originalFileName: string | null;
  pageCount: number | null;
  createdAt: string;
  signedUrl: string | null;
  kind: AttachmentKind;
  displayName: string;
  extension: string | null;
}

export function buildMobileAttachment(
  row: MobileAttachmentRow,
  signedUrl: string | null,
  fallbackName: string,
): MobileAttachment {
  const descriptor = {
    bucketId: row.bucket_id,
    mimeType: row.mime_type,
    originalFileName: row.original_file_name,
    storagePath: row.storage_path,
  };
  const durationValue =
    row.duration_seconds === null || row.duration_seconds === undefined
      ? null
      : Number(row.duration_seconds);

  return {
    id: row.id,
    timelineEntryId: row.timeline_entry_id,
    bucketId: row.bucket_id,
    mimeType: row.mime_type,
    fileSizeBytes: Number(row.file_size_bytes ?? 0),
    durationSeconds:
      durationValue !== null && Number.isFinite(durationValue) ? durationValue : null,
    widthPx: row.width_px,
    heightPx: row.height_px,
    originalFileName: row.original_file_name,
    pageCount: row.page_count,
    createdAt: row.created_at,
    signedUrl,
    kind: attachmentKindFor(descriptor),
    displayName: attachmentDisplayName(descriptor, fallbackName),
    extension: attachmentFileExtensionLabel(descriptor),
  };
}

export function groupMobileAttachments(attachments: MobileAttachment[]): {
  byEntry: Map<string, MobileAttachment[]>;
  unlinked: MobileAttachment[];
} {
  const byEntry = new Map<string, MobileAttachment[]>();
  const unlinked: MobileAttachment[] = [];

  for (const attachment of attachments) {
    if (!attachment.timelineEntryId) {
      unlinked.push(attachment);
      continue;
    }
    const list = byEntry.get(attachment.timelineEntryId) ?? [];
    list.push(attachment);
    byEntry.set(attachment.timelineEntryId, list);
  }

  return { byEntry, unlinked };
}

export function formatAttachmentBytes(bytes: number | null | undefined): string | null {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) {
    return null;
  }
  if (bytes < 1024) return `${Math.round(bytes)} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatAttachmentDuration(seconds: number | null | undefined): string | null {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return null;
  }
  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, '0')}`;
}
