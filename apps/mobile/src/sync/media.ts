import type { CaptureKind } from '../db/capture-queue';

export type MediaBucket = 'audio-notes' | 'visual-captures';
export type TimelineEntryType = 'text_note' | 'voice_memo' | 'image_capture';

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
};

export function bucketForKind(kind: CaptureKind): MediaBucket | null {
  if (kind === 'voice') return 'audio-notes';
  if (kind === 'image') return 'visual-captures';
  return null;
}

export function timelineEntryTypeForKind(kind: CaptureKind): TimelineEntryType {
  if (kind === 'voice') return 'voice_memo';
  if (kind === 'image') return 'image_capture';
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
