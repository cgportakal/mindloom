import { describe, expect, it } from 'vitest';
import {
  MAX_HIGHLIGHT_NOTE_LENGTH,
  MAX_QUOTE_LENGTH,
  quoteToIdeaTitle,
  validateHighlightInput,
} from './highlight';

const MEDIA_ID = '01a26b70-7f73-7aed-8cb2-7b1371e56947';
const IDEA_ID = '01a26b58-1796-7337-b048-01e06191ad10';

function validate(overrides: Partial<Record<string, unknown>> = {}) {
  return validateHighlightInput({
    mediaNodeId: MEDIA_ID,
    quotedText: 'Anlamlı bir alıntı',
    annotation: '',
    targetIdeaId: '',
    charStart: '10',
    charEnd: '28',
    ...overrides,
  });
}

describe('validateHighlightInput', () => {
  it('accepts a new idea target with offsets', () => {
    expect(validate()).toEqual({
      ok: true,
      value: {
        mediaNodeId: MEDIA_ID,
        quotedText: 'Anlamlı bir alıntı',
        annotation: '',
        targetIdeaId: null,
        charStart: 10,
        charEnd: 28,
      },
    });
  });

  it('accepts an existing idea target', () => {
    const result = validate({ targetIdeaId: IDEA_ID, annotation: '  not  ' });
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.targetIdeaId).toBe(IDEA_ID);
      expect(result.value.annotation).toBe('not');
    }
  });

  it('rejects invalid media ids', () => {
    expect(validate({ mediaNodeId: 'nope' })).toEqual({ ok: false, code: 'INVALID_REQUEST' });
  });

  it('rejects short quotes', () => {
    expect(validate({ quotedText: 'ab' })).toEqual({ ok: false, code: 'QUOTE_TOO_SHORT' });
    expect(validate({ quotedText: '   ' })).toEqual({ ok: false, code: 'QUOTE_TOO_SHORT' });
  });

  it('rejects long quotes and notes', () => {
    expect(validate({ quotedText: 'a'.repeat(MAX_QUOTE_LENGTH + 1) })).toEqual({
      ok: false,
      code: 'QUOTE_TOO_LONG',
    });
    expect(validate({ annotation: 'a'.repeat(MAX_HIGHLIGHT_NOTE_LENGTH + 1) })).toEqual({
      ok: false,
      code: 'NOTE_TOO_LONG',
    });
  });

  it('drops broken offsets instead of failing', () => {
    for (const offsets of [
      { charStart: 'x', charEnd: '20' },
      { charStart: '20', charEnd: '10' },
      { charStart: '-1', charEnd: '5' },
    ]) {
      const result = validate(offsets);
      expect(result.ok).toBe(true);
      if (result.ok) {
        expect(result.value.charStart).toBeNull();
        expect(result.value.charEnd).toBeNull();
      }
    }
  });
});

describe('quoteToIdeaTitle', () => {
  it('prefers the annotation first line', () => {
    expect(quoteToIdeaTitle('  İlk   satır\nİkinci', 'alıntı')).toBe('İlk satır');
  });

  it('falls back to the quote and truncates', () => {
    const title = quoteToIdeaTitle('', 'b'.repeat(200));
    expect(title.length).toBeLessThanOrEqual(80);
    expect(title.endsWith('…')).toBe(true);
  });
});
