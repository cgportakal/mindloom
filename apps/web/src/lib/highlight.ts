import { isUuid } from './ideas';

export const MAX_QUOTE_LENGTH = 5_000;
export const MAX_HIGHLIGHT_NOTE_LENGTH = 20_000;
export const MIN_QUOTE_LENGTH = 3;

export type HighlightActionErrorCode =
  | 'INVALID_REQUEST'
  | 'QUOTE_TOO_SHORT'
  | 'QUOTE_TOO_LONG'
  | 'NOTE_TOO_LONG'
  | 'UNAUTHENTICATED'
  | 'NOT_FOUND'
  | 'INSERT_FAILED';

export type HighlightActionState =
  | { status: 'idle' }
  | { status: 'success'; ideaId: string }
  | { status: 'error'; code: HighlightActionErrorCode };

export interface HighlightInput {
  mediaNodeId: string;
  quotedText: string;
  annotation: string;
  targetIdeaId: string | null;
  charStart: number | null;
  charEnd: number | null;
}

export type HighlightValidation =
  | { ok: true; value: HighlightInput }
  | { ok: false; code: 'INVALID_REQUEST' | 'QUOTE_TOO_SHORT' | 'QUOTE_TOO_LONG' | 'NOTE_TOO_LONG' };

function parseOffset(raw: unknown): number | null {
  if (typeof raw !== 'string' || !raw.trim()) {
    return null;
  }

  const value = Number(raw);
  return Number.isInteger(value) && value >= 0 ? value : null;
}

export function validateHighlightInput(raw: {
  mediaNodeId: unknown;
  quotedText: unknown;
  annotation: unknown;
  targetIdeaId: unknown;
  charStart: unknown;
  charEnd: unknown;
}): HighlightValidation {
  if (typeof raw.mediaNodeId !== 'string' || !isUuid(raw.mediaNodeId)) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }

  if (typeof raw.quotedText !== 'string') {
    return { ok: false, code: 'QUOTE_TOO_SHORT' };
  }

  const quotedText = raw.quotedText.trim();
  if (quotedText.length < MIN_QUOTE_LENGTH) {
    return { ok: false, code: 'QUOTE_TOO_SHORT' };
  }

  if (quotedText.length > MAX_QUOTE_LENGTH) {
    return { ok: false, code: 'QUOTE_TOO_LONG' };
  }

  const annotation = typeof raw.annotation === 'string' ? raw.annotation.trim() : '';
  if (annotation.length > MAX_HIGHLIGHT_NOTE_LENGTH) {
    return { ok: false, code: 'NOTE_TOO_LONG' };
  }

  const targetRaw = typeof raw.targetIdeaId === 'string' ? raw.targetIdeaId.trim() : '';
  if (targetRaw && !isUuid(targetRaw)) {
    return { ok: false, code: 'INVALID_REQUEST' };
  }

  const charStart = parseOffset(raw.charStart);
  const charEnd = parseOffset(raw.charEnd);
  const orderedOffsets =
    charStart !== null && charEnd !== null && charEnd >= charStart
      ? { charStart, charEnd }
      : { charStart: null, charEnd: null };

  return {
    ok: true,
    value: {
      mediaNodeId: raw.mediaNodeId,
      quotedText,
      annotation,
      targetIdeaId: targetRaw || null,
      ...orderedOffsets,
    },
  };
}

export interface ArticleHighlight {
  id: string;
  quotedText: string;
  annotation: string;
  ideaId: string | null;
  ideaTitle: string;
  createdAt: string;
}

const MAX_TITLE_LENGTH = 80;

export function quoteToIdeaTitle(annotation: string, quotedText: string): string {
  const source = annotation.trim() || quotedText.trim();
  const firstLine = source.split('\n')[0]?.trim() ?? '';
  const collapsed = firstLine.replace(/\s+/g, ' ').trim();

  if (collapsed.length <= MAX_TITLE_LENGTH) {
    return collapsed;
  }

  return `${collapsed.slice(0, MAX_TITLE_LENGTH - 1).trimEnd()}…`;
}
