import { describe, expect, it } from 'vitest';
import { combineNodeText } from './node-media-text';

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
