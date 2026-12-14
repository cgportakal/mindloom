import { describe, expect, it } from 'vitest';
import { combineNodeText, resolveTimelineTexts } from './node-media-text';

describe('combineNodeText', () => {
  it('joins captured text and media output', () => {
    expect(
      combineNodeText('Kafe fikri', ['Ses kaydı transkripti', 'Görseldeki menü']),
    ).toBe('Kafe fikri\n\nSes kaydı transkripti\n\nGörseldeki menü');
  });

  it('works when only media text exists', () => {
    expect(combineNodeText('   ', [null, ' OCR metni ', undefined])).toBe('OCR metni');
  });

  it('deduplicates identical parts and trims empties', () => {
    expect(combineNodeText('aynı', ['aynı', '  ', 'farklı'])).toBe('aynı\n\nfarklı');
  });

  it('returns an empty string when nothing exists', () => {
    expect(combineNodeText('', [null, undefined, '  '])).toBe('');
  });
});

describe('resolveTimelineTexts', () => {
  it('prefers the latest revision for an entry', () => {
    const rows = [
      {
        id: 'entry-1',
        transcript_text: 'Orijinal transkript',
        ocr_text: null,
        extracted_text: null,
      },
    ];
    const revisions = [
      { timeline_entry_id: 'entry-1', corrected_text: 'Yeni düzeltme' },
      { timeline_entry_id: 'entry-1', corrected_text: 'Eski düzeltme' },
    ];

    expect(resolveTimelineTexts(rows, revisions)).toEqual(['Yeni düzeltme']);
  });

  it('keeps original media texts when no revision exists', () => {
    const rows = [
      {
        id: 'entry-1',
        transcript_text: 'Ses',
        ocr_text: null,
        extracted_text: null,
      },
      {
        id: 'entry-2',
        transcript_text: null,
        ocr_text: 'OCR metni',
        extracted_text: null,
      },
    ];

    expect(resolveTimelineTexts(rows, [])).toEqual([
      'Ses',
      null,
      null,
      null,
      'OCR metni',
      null,
    ]);
  });
});
