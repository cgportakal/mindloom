import { describe, expect, it } from 'vitest';
import {
  ideaDisplayTitle,
  validateIdeaDocumentInput,
  type MobileIdeaRow,
} from './ideas';

function idea(overrides: Partial<MobileIdeaRow> = {}): MobileIdeaRow {
  return {
    id: '11111111-1111-4111-8111-111111111111',
    title: '',
    current_content_md: '',
    updated_at: '2026-12-11T10:00:00.000Z',
    ...overrides,
  };
}

describe('ideaDisplayTitle', () => {
  it('prefers the title', () => {
    expect(ideaDisplayTitle(idea({ title: ' Kafe fikri ' }), 'Başlıksız')).toBe('Kafe fikri');
  });

  it('falls back to the first content line', () => {
    expect(
      ideaDisplayTitle(idea({ current_content_md: 'İlk satır\nİkinci satır' }), 'Başlıksız'),
    ).toBe('İlk satır');
  });

  it('falls back to the provided label', () => {
    expect(ideaDisplayTitle(idea(), 'Başlıksız')).toBe('Başlıksız');
  });
});

describe('validateIdeaDocumentInput', () => {
  it('trims title and content', () => {
    expect(validateIdeaDocumentInput('  Kafe  ', '  İçerik  ')).toEqual({
      ok: true,
      title: 'Kafe',
      content: 'İçerik',
    });
  });

  it('rejects empty content, long title and long content', () => {
    expect(validateIdeaDocumentInput('Başlık', '   ')).toEqual({
      ok: false,
      code: 'EMPTY_CONTENT',
    });
    expect(validateIdeaDocumentInput('a'.repeat(201), 'içerik')).toEqual({
      ok: false,
      code: 'TITLE_TOO_LONG',
    });
    expect(validateIdeaDocumentInput('Başlık', 'a'.repeat(50_001))).toEqual({
      ok: false,
      code: 'CONTENT_TOO_LONG',
    });
  });
});
