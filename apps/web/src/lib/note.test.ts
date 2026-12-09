import { describe, expect, it } from 'vitest';
import { MAX_NOTE_LENGTH, validateNoteText } from './note';

describe('validateNoteText', () => {
  it('trims surrounding whitespace', () => {
    expect(validateNoteText('  yeni not  ')).toEqual({ ok: true, text: 'yeni not' });
  });

  it('rejects empty and whitespace-only input', () => {
    expect(validateNoteText('')).toEqual({ ok: false, code: 'EMPTY_NOTE' });
    expect(validateNoteText('   \n\t ')).toEqual({ ok: false, code: 'EMPTY_NOTE' });
  });

  it('rejects non-string values', () => {
    expect(validateNoteText(null)).toEqual({ ok: false, code: 'EMPTY_NOTE' });
    expect(validateNoteText(42)).toEqual({ ok: false, code: 'EMPTY_NOTE' });
    expect(validateNoteText(undefined)).toEqual({ ok: false, code: 'EMPTY_NOTE' });
  });

  it('accepts the maximum length', () => {
    expect(validateNoteText('a'.repeat(MAX_NOTE_LENGTH)).ok).toBe(true);
  });

  it('rejects content above the maximum length', () => {
    expect(validateNoteText('a'.repeat(MAX_NOTE_LENGTH + 1))).toEqual({
      ok: false,
      code: 'NOTE_TOO_LONG',
    });
  });

  it('measures length after trimming', () => {
    const padded = `  ${'a'.repeat(MAX_NOTE_LENGTH)}  `;
    expect(validateNoteText(padded).ok).toBe(true);
  });
});
