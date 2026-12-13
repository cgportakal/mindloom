export const MAX_DOCUMENT_UPLOAD_BYTES = 25 * 1024 * 1024;

export type DocumentUploadErrorCode =
  | 'DOCUMENT_TOO_LARGE'
  | 'UNSUPPORTED_DOCUMENT';

const MIME_EXTENSIONS: Record<string, string> = {
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/msword': '.doc',
  'application/vnd.ms-excel': '.xls',
};

const EXTENSION_MIMES: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.doc': 'application/msword',
  '.xls': 'application/vnd.ms-excel',
};

export const DOCUMENT_UPLOAD_ACCEPT = Object.keys(MIME_EXTENSIONS).join(',');

export function documentMimeForUpload(
  fileName: string | null | undefined,
  mimeType: string | null | undefined,
): string | null {
  const normalized = (mimeType ?? '').trim().toLowerCase();
  if (MIME_EXTENSIONS[normalized]) {
    return normalized;
  }

  const match = /\.(pdf|docx|xlsx|doc|xls)$/i.exec(fileName ?? '');
  return match ? (EXTENSION_MIMES[`.${match[1].toLowerCase()}`] ?? null) : null;
}

export function documentExtensionForMime(mimeType: string): string | null {
  return MIME_EXTENSIONS[mimeType.toLowerCase()] ?? null;
}

export function validateDocumentUpload(params: {
  fileName: string | null | undefined;
  mimeType: string | null | undefined;
  sizeBytes: number;
}): { ok: true; mimeType: string; extension: string } | { ok: false; code: DocumentUploadErrorCode } {
  if (params.sizeBytes > MAX_DOCUMENT_UPLOAD_BYTES) {
    return { ok: false, code: 'DOCUMENT_TOO_LARGE' };
  }

  const mimeType = documentMimeForUpload(params.fileName, params.mimeType);
  const extension = mimeType ? documentExtensionForMime(mimeType) : null;

  if (!mimeType || !extension) {
    return { ok: false, code: 'UNSUPPORTED_DOCUMENT' };
  }

  return { ok: true, mimeType, extension };
}

export function buildDocumentStoragePath(params: {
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
