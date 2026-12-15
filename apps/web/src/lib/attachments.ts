import {
  attachmentDisplayName,
  attachmentFileExtensionLabel,
  attachmentKindFor,
  type AttachmentKind,
} from '@mindloom/shared';

export const TIMELINE_ATTACHMENT_BUCKETS = [
  'audio-notes',
  'visual-captures',
  'video-captures',
  'article-snapshots',
  'documents',
] as const;

export const ATTACHMENT_SIGNED_URL_TTL_SECONDS = 60 * 60;

export interface IdeaAttachmentRow {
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

export interface IdeaAttachmentView extends Omit<IdeaAttachmentRow, 'duration_seconds'> {
  duration_seconds: number | null;
  kind: AttachmentKind;
  displayName: string;
  extension: string | null;
  url: string | null;
}

export function buildIdeaAttachmentView(
  row: IdeaAttachmentRow,
  url: string | null,
  fallbackName: string,
): IdeaAttachmentView {
  const descriptor = {
    bucketId: row.bucket_id,
    mimeType: row.mime_type,
    originalFileName: row.original_file_name,
    storagePath: row.storage_path,
  };
  const duration =
    row.duration_seconds === null || row.duration_seconds === undefined
      ? null
      : Number(row.duration_seconds);

  return {
    ...row,
    duration_seconds: duration !== null && Number.isFinite(duration) ? duration : null,
    kind: attachmentKindFor(descriptor),
    displayName: attachmentDisplayName(descriptor, fallbackName),
    extension: attachmentFileExtensionLabel(descriptor),
    url,
  };
}

export function groupAttachmentsByTimelineEntry(attachments: IdeaAttachmentView[]): {
  byEntry: Map<string, IdeaAttachmentView[]>;
  unlinked: IdeaAttachmentView[];
} {
  const byEntry = new Map<string, IdeaAttachmentView[]>();
  const unlinked: IdeaAttachmentView[] = [];

  for (const attachment of attachments) {
    if (!attachment.timeline_entry_id) {
      unlinked.push(attachment);
      continue;
    }

    const list = byEntry.get(attachment.timeline_entry_id) ?? [];
    list.push(attachment);
    byEntry.set(attachment.timeline_entry_id, list);
  }

  return { byEntry, unlinked };
}
