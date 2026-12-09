export const MAX_TITLE_LENGTH = 200;
export const MAX_DOCUMENT_LENGTH = 50_000;

export type DocumentActionErrorCode =
  | 'INVALID_REQUEST'
  | 'INVALID_TITLE'
  | 'TITLE_TOO_LONG'
  | 'EMPTY_CONTENT'
  | 'CONTENT_TOO_LONG'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'UPDATE_FAILED';

export type DocumentActionState =
  | { status: 'idle' }
  | { status: 'success' }
  | { status: 'error'; code: DocumentActionErrorCode };

export type DocumentValidation =
  | { ok: true; title: string; content: string }
  | { ok: false; code: 'INVALID_TITLE' | 'TITLE_TOO_LONG' | 'EMPTY_CONTENT' | 'CONTENT_TOO_LONG' };

export function validateDocumentInput(rawTitle: unknown, rawContent: unknown): DocumentValidation {
  if (rawTitle !== null && typeof rawTitle !== 'string') {
    return { ok: false, code: 'INVALID_TITLE' };
  }

  if (typeof rawContent !== 'string') {
    return { ok: false, code: 'EMPTY_CONTENT' };
  }

  const title = (rawTitle ?? '').trim();
  const content = rawContent.trim();

  if (title.length > MAX_TITLE_LENGTH) {
    return { ok: false, code: 'TITLE_TOO_LONG' };
  }

  if (!content) {
    return { ok: false, code: 'EMPTY_CONTENT' };
  }

  if (content.length > MAX_DOCUMENT_LENGTH) {
    return { ok: false, code: 'CONTENT_TOO_LONG' };
  }

  return { ok: true, title, content };
}
