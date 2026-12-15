export type AttachmentKind = 'image' | 'audio' | 'video' | 'document' | 'other';

export interface AttachmentDescriptorInput {
  bucketId?: string | null;
  mimeType?: string | null;
  originalFileName?: string | null;
  storagePath?: string | null;
}

const IMAGE_EXTENSIONS = new Set([
  'jpg',
  'jpeg',
  'png',
  'webp',
  'gif',
  'heic',
  'heif',
  'bmp',
  'svg',
  'avif',
]);
const AUDIO_EXTENSIONS = new Set([
  'mp3',
  'm4a',
  'aac',
  'wav',
  'ogg',
  'oga',
  'opus',
  'flac',
]);
const VIDEO_EXTENSIONS = new Set(['mp4', 'mov', 'm4v', 'webm', 'mkv', 'avi', '3gp']);
const DOCUMENT_EXTENSIONS = new Set([
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'txt',
  'md',
  'csv',
  'rtf',
  'odt',
]);

function normalizedMime(mimeType: string | null | undefined): string {
  return (mimeType ?? '').trim().toLowerCase().split(';', 1)[0] ?? '';
}

function extensionOf(value: string | null | undefined): string | null {
  const trimmed = (value ?? '').trim();
  if (!trimmed) {
    return null;
  }
  const fileName = trimmed.split(/[\\/]/).at(-1) ?? '';
  const dotIndex = fileName.lastIndexOf('.');
  if (dotIndex <= 0 || dotIndex === fileName.length - 1) {
    return null;
  }
  return fileName.slice(dotIndex + 1).toLowerCase();
}

export function attachmentKindFor(input: AttachmentDescriptorInput): AttachmentKind {
  const mime = normalizedMime(input.mimeType);
  if (mime.startsWith('image/')) return 'image';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('video/')) return 'video';
  if (
    mime === 'application/pdf' ||
    mime.startsWith('text/') ||
    mime.includes('word') ||
    mime.includes('document') ||
    mime.includes('spreadsheet') ||
    mime.includes('excel') ||
    mime.includes('presentation') ||
    mime.includes('powerpoint') ||
    mime.includes('opendocument')
  ) {
    return 'document';
  }

  const bucket = (input.bucketId ?? '').trim().toLowerCase();
  if (bucket === 'audio-notes') return 'audio';
  if (bucket === 'visual-captures') return 'image';
  if (bucket === 'video-captures') return 'video';
  if (bucket === 'documents' || bucket === 'article-snapshots') return 'document';

  const extension =
    extensionOf(input.originalFileName) ?? extensionOf(input.storagePath);
  if (extension) {
    if (IMAGE_EXTENSIONS.has(extension)) return 'image';
    if (AUDIO_EXTENSIONS.has(extension)) return 'audio';
    if (VIDEO_EXTENSIONS.has(extension)) return 'video';
    if (DOCUMENT_EXTENSIONS.has(extension)) return 'document';
  }

  return 'other';
}

export function attachmentDisplayName(
  input: AttachmentDescriptorInput,
  fallback: string,
): string {
  const original = (input.originalFileName ?? '').trim();
  if (original) {
    return original;
  }

  const path = (input.storagePath ?? '').trim();
  const baseName = path.split(/[\\/]/).filter(Boolean).at(-1)?.trim();
  if (baseName) {
    return baseName;
  }

  return fallback;
}

export function attachmentFileExtensionLabel(input: AttachmentDescriptorInput): string | null {
  const extension =
    extensionOf(input.originalFileName) ?? extensionOf(input.storagePath);
  if (!extension || extension.length > 8) {
    return null;
  }
  return extension.toUpperCase();
}
