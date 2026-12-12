import { isUuid } from './ideas';

export const MAX_ANCHOR_NOTE_LENGTH = 20_000;
export const MAX_ANCHOR_TIMESTAMP_SECONDS = 24 * 60 * 60;

export type AnchorActionErrorCode =
  | 'INVALID_REQUEST'
  | 'EMPTY_NOTE'
  | 'NOTE_TOO_LONG'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'INSERT_FAILED';

export type AnchorActionState =
  | { status: 'idle' }
  | { status: 'success'; ideaId: string }
  | { status: 'error'; code: AnchorActionErrorCode };

export interface AnchorInput {
  attachmentId: string;
  timestampSeconds: number;
  note: string;
  targetIdeaId: string | null;
}

export type AnchorValidation =
  | { ok: true; value: AnchorInput }
  | { ok: false; code: 'INVALID_REQUEST' | 'EMPTY_NOTE' | 'NOTE_TOO_LONG' };

function parseTimestamp(raw: unknown): number | null {
  if (typeof raw !== 'string' && typeof raw !== 'number') {
    return null;
  }

  const value = Number(raw);
  if (!Number.isInteger(value) || value < 0 || value > MAX_ANCHOR_TIMESTAMP_SECONDS) {
    return null;
  }

  return value;
}

export function validateAnchorInput(raw: {
  attachmentId: unknown;
  timestampSeconds: unknown;
  note: unknown;
  targetIdeaId: unknown;
}): AnchorValidation {
  if (typeof raw.attachmentId !== 'string' || !isUuid(raw.attachmentId)) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }

  const timestampSeconds = parseTimestamp(raw.timestampSeconds);
  if (timestampSeconds === null) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }

  const targetRaw = typeof raw.targetIdeaId === 'string' ? raw.targetIdeaId.trim() : '';
  if (targetRaw && !isUuid(targetRaw)) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }

  if (typeof raw.note !== 'string') {
    return { ok: false, code: 'EMPTY_NOTE' };
  }

  const note = raw.note.trim();
  if (!note) {
    return { ok: false, code: 'EMPTY_NOTE' };
  }

  if (note.length > MAX_ANCHOR_NOTE_LENGTH) {
    return { ok: false, code: 'NOTE_TOO_LONG' };
  }

  return {
    ok: true,
    value: {
      attachmentId: raw.attachmentId,
      timestampSeconds,
      note,
      targetIdeaId: targetRaw || null,
    },
  };
}

const MAX_IDEA_TITLE_LENGTH = 80;

export function anchorNoteToIdeaTitle(note: string): string {
  const firstLine = note.split('\n')[0]?.trim() ?? '';
  const collapsed = firstLine.replace(/\s+/g, ' ').trim();

  if (collapsed.length <= MAX_IDEA_TITLE_LENGTH) {
    return collapsed;
  }

  return `${collapsed.slice(0, MAX_IDEA_TITLE_LENGTH - 1).trimEnd()}…`;
}
