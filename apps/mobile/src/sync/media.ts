import type { CaptureKind } from '../db/capture-queue';

export type MediaBucket = 'audio-notes' | 'visual-captures' | 'video-captures' | 'documents';
export type TimelineEntryType =
  | 'text_note'
  | 'voice_memo'
  | 'image_capture'
  | 'video_capture'
  | 'document_capture';

const MIME_EXTENSIONS: Record<string, string> = {
  'audio/mp4': '.m4a',
  'audio/m4a': '.m4a',
  'audio/mpeg': '.mp3',
  'audio/webm': '.webm',
  'audio/wav': '.wav',
  'audio/ogg': '.ogg',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/heic': '.heic',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-m4v': '.m4v',
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/msword': '.doc',
  'application/vnd.ms-excel': '.xls',
};

export function bucketForKind(kind: CaptureKind): MediaBucket | null {
  if (kind === 'voice') return 'audio-notes';
  if (kind === 'image') return 'visual-captures';
  if (kind === 'video') return 'video-captures';
  if (kind === 'document') return 'documents';
  return null;
}

export function timelineEntryTypeForKind(kind: CaptureKind): TimelineEntryType {
  if (kind === 'voice') return 'voice_memo';
  if (kind === 'image') return 'image_capture';
  if (kind === 'video') return 'video_capture';
  if (kind === 'document') return 'document_capture';
  return 'text_note';
}

export function extensionForMime(mimeType: string | null | undefined): string {
  if (!mimeType) return '';
  return MIME_EXTENSIONS[mimeType.toLowerCase()] ?? '';
}

export function normalizeExtension(extension: string | null | undefined): string {
  if (!extension) return '';
  return extension.startsWith('.') ? extension.toLowerCase() : `.${extension.toLowerCase()}`;
}

export function buildStoragePath(params: {
  workspaceId: string;
  nodeId: string;
  clientMutationId: string;
  extension: string;
}): string {
  const extension = normalizeExtension(params.extension);
  return `${params.workspaceId}/${params.nodeId}/${params.clientMutationId}${extension}`;
}

export const MAX_DOCUMENT_BYTES = 25 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;

export const DOCUMENT_EXTENSION_MIMES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.doc': 'application/msword',
  '.xls': 'application/vnd.ms-excel',
};

export function documentMimeFor(
  fileName: string | null | undefined,
  fallback = 'application/pdf',
): string {
  const extension = normalizeExtension(
    fileName?.includes('.') ? fileName.slice(fileName.lastIndexOf('.')) : '',
  );
  return DOCUMENT_EXTENSION_MIMES[extension] ?? fallback;
}

/** Belge seçicide kabul edilen MIME türleri. */
export const DOCUMENT_PICKER_MIME_TYPES = Object.values(DOCUMENT_EXTENSION_MIMES);
