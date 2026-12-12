import { describe, expect, it } from 'vitest';
import {
  anchorNoteToIdeaTitle,
  MAX_ANCHOR_NOTE_LENGTH,
  validateAnchorInput,
} from './media-anchor';

const ATTACHMENT_ID = '01a26afa-e83c-733a-9609-e528d4ac0041';
const IDEA_ID = '01a26b19-23d2-7dcf-a776-4b673756b4ef';

describe('validateAnchorInput', () => {
  it('accepts a new idea target', () => {
    const result = validateAnchorInput({
      attachmentId: ATTACHMENT_ID,
      timestampSeconds: '42',
      note: '  Bu an önemli  ',
      targetIdeaId: '',
    });

    expect(result).toEqual({
      ok: true,
      value: {
        attachmentId: ATTACHMENT_ID,
        timestampSeconds: 42,
        note: 'Bu an önemli',
        targetIdeaId: null,
      },
    });
  });

  it('accepts an existing idea target', () => {
    const result = validateAnchorInput({
      attachmentId: ATTACHMENT_ID,
      timestampSeconds: 0,
      note: 'Not',
      targetIdeaId: IDEA_ID,
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.targetIdeaId).toBe(IDEA_ID);
    }
  });

  it('rejects invalid attachment ids', () => {
    expect(
      validateAnchorInput({
        attachmentId: 'not-a-uuid',
        timestampSeconds: 1,
        note: 'Not',
        targetIdeaId: '',
      }),
    ).toEqual({ ok: false, code: 'INVALID_REQUEST' });
  });

  it('rejects invalid timestamps', () => {
    for (const timestamp of ['-1', '1.5', 'abc', 86_401]) {
      expect(
        validateAnchorInput({
          attachmentId: ATTACHMENT_ID,
          timestampSeconds: timestamp,
          note: 'Not',
          targetIdeaId: '',
        }).ok,
      ).toBe(false);
    }
  });

  it('rejects invalid idea targets', () => {
    expect(
      validateAnchorInput({
        attachmentId: ATTACHMENT_ID,
        timestampSeconds: 1,
        note: 'Not',
        targetIdeaId: 'idea-1',
      }),
    ).toEqual({ ok: false, code: 'INVALID_REQUEST' });
  });

  it('rejects empty notes', () => {
    expect(
      validateAnchorInput({
        attachmentId: ATTACHMENT_ID,
        timestampSeconds: 1,
        note: '   ',
        targetIdeaId: '',
      }),
    ).toEqual({ ok: false, code: 'EMPTY_NOTE' });
  });

  it('rejects notes above the limit', () => {
    expect(
      validateAnchorInput({
        attachmentId: ATTACHMENT_ID,
        timestampSeconds: 1,
        note: 'a'.repeat(MAX_ANCHOR_NOTE_LENGTH + 1),
        targetIdeaId: '',
      }),
    ).toEqual({ ok: false, code: 'NOTE_TOO_LONG' });
  });
});

describe('anchorNoteToIdeaTitle', () => {
  it('uses the first line and collapses whitespace', () => {
    expect(anchorNoteToIdeaTitle('  İlk   satır\nİkinci satır')).toBe('İlk satır');
  });

  it('truncates long titles', () => {
    const title = anchorNoteToIdeaTitle('a'.repeat(200));
    expect(title.length).toBeLessThanOrEqual(80);
    expect(title.endsWith('…')).toBe(true);
  });

  it('returns an empty string for blank notes', () => {
    expect(anchorNoteToIdeaTitle('   ')).toBe('');
  });
});
