export const MAX_NOTE_LENGTH = 20_000;

export type NoteActionErrorCode =
  | 'INVALID_REQUEST'
  | 'EMPTY_NOTE'
  | 'NOTE_TOO_LONG'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'INSERT_FAILED';

export type NoteActionState =
  | { status: 'idle' }
  | { status: 'success' }
  | { status: 'error'; code: NoteActionErrorCode };

export type NoteValidation =
  | { ok: true; text: string }
  | { ok: false; code: 'EMPTY_NOTE' | 'NOTE_TOO_LONG' };

export function validateNoteText(rawText: unknown): NoteValidation {
  if (typeof rawText !== 'string') {
    return { ok: false, code: 'EMPTY_NOTE' };
  }

  const text = rawText.trim();
  if (!text) {
    return { ok: false, code: 'EMPTY_NOTE' };
  }

  if (text.length > MAX_NOTE_LENGTH) {
    return { ok: false, code: 'NOTE_TOO_LONG' };
  }

  return { ok: true, text };
}
