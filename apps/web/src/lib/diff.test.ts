import { describe, expect, it } from 'vitest';
import { diffLines } from './diff';

describe('diffLines', () => {
  it('returns no rows for two empty documents', () => {
    expect(diffLines('', '')).toEqual([]);
  });

  it('marks identical documents as unchanged', () => {
    expect(diffLines('bir\niki', 'bir\niki')).toEqual([
      { type: 'same', text: 'bir' },
      { type: 'same', text: 'iki' },
    ]);
  });

  it('detects added lines', () => {
    expect(diffLines('bir', 'bir\niki')).toEqual([
      { type: 'same', text: 'bir' },
      { type: 'added', text: 'iki' },
    ]);
  });

  it('detects removed lines', () => {
    expect(diffLines('bir\niki', 'bir')).toEqual([
      { type: 'same', text: 'bir' },
      { type: 'removed', text: 'iki' },
    ]);
  });

  it('detects a replaced line', () => {
    expect(diffLines('bir\niki', 'bir\nüç')).toEqual([
      { type: 'same', text: 'bir' },
      { type: 'removed', text: 'iki' },
      { type: 'added', text: 'üç' },
    ]);
  });

  it('keeps unchanged lines between edits in order', () => {
    const rows = diffLines('a\nb\nc\nd', 'a\nc\nd\ne');

    expect(rows).toEqual([
      { type: 'same', text: 'a' },
      { type: 'removed', text: 'b' },
      { type: 'same', text: 'c' },
      { type: 'same', text: 'd' },
      { type: 'added', text: 'e' },
    ]);
  });

  it('normalizes CRLF line endings', () => {
    expect(diffLines('a\r\nb', 'a\nb')).toEqual([
      { type: 'same', text: 'a' },
      { type: 'same', text: 'b' },
    ]);
  });
});
