import { describe, expect, it } from 'vitest';
import {
  MAX_DOCUMENT_LENGTH,
  MAX_TITLE_LENGTH,
  validateDocumentInput,
} from './document';

describe('validateDocumentInput', () => {
  it('trims title and content', () => {
    expect(validateDocumentInput('  Başlık  ', '  içerik  ')).toEqual({
      ok: true,
      title: 'Başlık',
      content: 'içerik',
    });
  });

  it('allows an empty title', () => {
    expect(validateDocumentInput('', 'içerik')).toEqual({
      ok: true,
      title: '',
      content: 'içerik',
    });
    expect(validateDocumentInput(null, 'içerik').ok).toBe(true);
  });

  it('rejects non-string titles', () => {
    expect(validateDocumentInput(42, 'içerik')).toEqual({
      ok: false,
      code: 'INVALID_TITLE',
    });
  });

  it('rejects titles above the limit', () => {
    expect(validateDocumentInput('a'.repeat(MAX_TITLE_LENGTH + 1), 'içerik')).toEqual({
      ok: false,
      code: 'TITLE_TOO_LONG',
    });
  });

  it('accepts the title limit exactly', () => {
    expect(validateDocumentInput('a'.repeat(MAX_TITLE_LENGTH), 'içerik').ok).toBe(true);
  });

  it('rejects empty and whitespace-only content', () => {
    expect(validateDocumentInput('Başlık', '')).toEqual({
      ok: false,
      code: 'EMPTY_CONTENT',
    });
    expect(validateDocumentInput('Başlık', '   \n ')).toEqual({
      ok: false,
      code: 'EMPTY_CONTENT',
    });
    expect(validateDocumentInput('Başlık', null)).toEqual({
      ok: false,
      code: 'EMPTY_CONTENT',
    });
  });

  it('accepts the document limit and rejects one character more', () => {
    expect(validateDocumentInput('', 'a'.repeat(MAX_DOCUMENT_LENGTH)).ok).toBe(true);
    expect(validateDocumentInput('', 'a'.repeat(MAX_DOCUMENT_LENGTH + 1))).toEqual({
      ok: false,
      code: 'CONTENT_TOO_LONG',
    });
  });

  it('measures limits after trimming', () => {
    const padded = `  ${'a'.repeat(MAX_DOCUMENT_LENGTH)}  `;
    expect(validateDocumentInput('', padded).ok).toBe(true);
  });
});
