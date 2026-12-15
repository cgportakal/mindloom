export const MAX_VIDEO_UPLOAD_BYTES = 50 * 1024 * 1024;

export type VideoUploadErrorCode = 'VIDEO_TOO_LARGE' | 'UNSUPPORTED_VIDEO';

const MIME_EXTENSIONS: Record<string, string> = {
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
  'video/x-m4v': '.m4v',
};

const EXTENSION_MIMES: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
  '.m4v': 'video/x-m4v',
};

export const VIDEO_UPLOAD_ACCEPT = Object.keys(MIME_EXTENSIONS).join(',');

export function videoMimeForUpload(
  fileName: string | null | undefined,
  mimeType: string | null | undefined,
): string | null {
  const normalized = (mimeType ?? '').trim().toLowerCase();
  if (MIME_EXTENSIONS[normalized]) {
    return normalized;
  }

  const match = /\.(mp4|webm|mov|m4v)$/i.exec(fileName ?? '');
  return match ? (EXTENSION_MIMES[`.${match[1].toLowerCase()}`] ?? null) : null;
}

export function videoExtensionForMime(mimeType: string): string | null {
  return MIME_EXTENSIONS[mimeType.toLowerCase()] ?? null;
}

export function validateVideoUpload(params: {
  fileName: string | null | undefined;
  mimeType: string | null | undefined;
  sizeBytes: number;
}):
  | { ok: true; mimeType: string; extension: string }
  | { ok: false; code: VideoUploadErrorCode } {
  if (params.sizeBytes > MAX_VIDEO_UPLOAD_BYTES) {
    return { ok: false, code: 'VIDEO_TOO_LARGE' };
  }

  const mimeType = videoMimeForUpload(params.fileName, params.mimeType);
  const extension = mimeType ? videoExtensionForMime(mimeType) : null;

  if (!mimeType || !extension) {
    return { ok: false, code: 'UNSUPPORTED_VIDEO' };
  }

  return { ok: true, mimeType, extension };
}

export function buildVideoStoragePath(params: {
  workspaceId: string;
  nodeId: string;
  clientMutationId: string;
  extension: string;
}): string {
  const extension = params.extension.startsWith('.')
    ? params.extension.toLowerCase()
    : `.${params.extension.toLowerCase()}`;
  return `${params.workspaceId}/${params.nodeId}/${params.clientMutationId}${extension}`;
}
