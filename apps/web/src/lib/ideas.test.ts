import { describe, expect, it } from 'vitest';
import { getMessages } from '@mindloom/shared';
import {
  buildIdeaHref,
  buildIdeaSearchQuery,
  DOCUMENT_PREVIEW_CHARS,
  entryTypeLabel,
  entryTypeLabelKey,
  firstParam,
  getIdeaExcerpt,
  getIdeaTitle,
  isIdeaStage,
  isUuid,
  parseStageFilter,
  previewDocumentText,
  stageLabel,
  stageLabelKey,
} from './ideas';

const messages = getMessages('tr');
const UUID = '3f5c2a1e-9b7d-4c8e-8f2a-1b3c5d7e9f01';

describe('firstParam', () => {
  it('returns scalars and array values', () => {
    expect(firstParam('seed')).toBe('seed');
    expect(firstParam(['a', 'b'])).toBe('a');
    expect(firstParam(undefined)).toBeUndefined();
  });
});

describe('isUuid', () => {
  it('accepts a valid UUID', () => {
    expect(isUuid(UUID)).toBe(true);
  });

  it('rejects malformed values', () => {
    expect(isUuid('not-a-uuid')).toBe(false);
    expect(isUuid('')).toBe(false);
    expect(isUuid(undefined)).toBe(false);
    expect(isUuid('3f5c2a1e-9b7d-4c8e-8f2a')).toBe(false);
  });
});

describe('stage helpers', () => {
  it('recognises every stage', () => {
    for (const stage of ['seed', 'sprout', 'project', 'archived']) {
      expect(isIdeaStage(stage)).toBe(true);
    }
  });

  it('rejects unknown stages', () => {
    expect(isIdeaStage('done')).toBe(false);
    expect(parseStageFilter('done')).toBeNull();
    expect(parseStageFilter(undefined)).toBeNull();
  });

  it('maps stages to translated labels', () => {
    expect(stageLabelKey('seed')).toBe('stageSeed');
    expect(stageLabel('sprout', messages)).toBe(messages.stageSprout);
    expect(stageLabel('unknown', messages)).toBeNull();
  });
});

describe('entryTypeLabel', () => {
  it('maps known timeline entry types', () => {
    expect(entryTypeLabelKey('voice_memo')).toBe('entryVoiceMemo');
    expect(entryTypeLabelKey('video_capture')).toBe('entryVideo');
    expect(entryTypeLabelKey('document_capture')).toBe('entryDocument');
    expect(entryTypeLabel('text_note', messages)).toBe(messages.entryTextNote);
  });

  it('falls back to the raw type for unknown entries', () => {
    expect(entryTypeLabelKey('custom_event')).toBeNull();
    expect(entryTypeLabel('custom_event', messages)).toBe('custom_event');
  });
});

describe('getIdeaTitle', () => {
  it('prefers the explicit title', () => {
    expect(getIdeaTitle('  Kafe fikri  ', 'içerik')).toBe('Kafe fikri');
  });

  it('falls back to the first content line', () => {
    expect(getIdeaTitle('', '  İlk satır  \nikinci satır')).toBe('İlk satır');
  });

  it('returns an empty string when both are empty', () => {
    expect(getIdeaTitle('   ', '   ')).toBe('');
  });
});

describe('getIdeaExcerpt', () => {
  it('collapses whitespace', () => {
    expect(getIdeaExcerpt('bir   iki\nüç')).toBe('bir iki üç');
  });

  it('returns short content unchanged', () => {
    expect(getIdeaExcerpt('kısa metin')).toBe('kısa metin');
  });

  it('truncates long content on a word boundary', () => {
    const excerpt = getIdeaExcerpt('kelime '.repeat(40), 30);

    expect(excerpt.endsWith('…')).toBe(true);
    expect(excerpt.length).toBeLessThanOrEqual(31);
  });
});

describe('buildIdeaSearchQuery', () => {
  it('trims and returns null for empty input', () => {
    expect(buildIdeaSearchQuery('  ')).toBeNull();
    expect(buildIdeaSearchQuery(undefined)).toBeNull();
  });

  it('caps very long queries', () => {
    expect(buildIdeaSearchQuery('a'.repeat(500))).toHaveLength(200);
  });
});

describe('buildIdeaHref', () => {
  it('returns the bare root when there are no filters', () => {
    expect(buildIdeaHref(null, undefined)).toBe('/');
    expect(buildIdeaHref(null, '   ')).toBe('/');
  });

  it('encodes the stage filter', () => {
    expect(buildIdeaHref('seed', undefined)).toBe('/?stage=seed');
  });

  it('encodes search terms', () => {
    expect(buildIdeaHref(null, 'kafe fikri')).toBe('/?q=kafe+fikri');
  });

  it('combines stage and query', () => {
    expect(buildIdeaHref('sprout', 'kafe')).toBe('/?stage=sprout&q=kafe');
  });
});

describe('previewDocumentText', () => {
  it('keeps short documents unchanged', () => {
    expect(previewDocumentText('  kısa belge  ')).toEqual({
      text: 'kısa belge',
      truncated: false,
    });
  });

  it('truncates long documents for the timeline', () => {
    const preview = previewDocumentText('a'.repeat(DOCUMENT_PREVIEW_CHARS + 100));
    expect(preview.truncated).toBe(true);
    expect(preview.text.length).toBeLessThanOrEqual(DOCUMENT_PREVIEW_CHARS + 1);
    expect(preview.text.endsWith('…')).toBe(true);
  });
});
