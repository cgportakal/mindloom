import { describe, expect, it } from 'vitest';
import { computeHunks, mergeThreeWay, mergeTitles, resolveMerge } from './merge';

function resolveAll(result: ReturnType<typeof mergeThreeWay>, choice: 'ours' | 'theirs') {
  const choices: Record<number, 'ours' | 'theirs'> = {};
  for (const conflict of result.conflicts) {
    choices[conflict.index] = choice;
  }
  return resolveMerge(result, choices);
}

describe('computeHunks', () => {
  it('returns no hunks for identical content', () => {
    expect(computeHunks(['a', 'b'], ['a', 'b'])).toEqual([]);
  });

  it('returns a replacement hunk', () => {
    expect(computeHunks(['a', 'b'], ['a', 'c'])).toEqual([{ start: 1, end: 2, lines: ['c'] }]);
  });

  it('returns an insertion hunk', () => {
    expect(computeHunks(['a', 'b'], ['a', 'x', 'b'])).toEqual([{ start: 1, end: 1, lines: ['x'] }]);
  });
});

describe('mergeThreeWay', () => {
  it('keeps both sides when changes do not overlap', () => {
    const result = mergeThreeWay('a\nb\nc', 'a\nB\nc', 'a\nb\nc\nd');

    expect(result.hasConflicts).toBe(false);
    expect(resolveMerge(result, {})).toBe('a\nB\nc\nd');
  });

  it('applies identical changes once', () => {
    const result = mergeThreeWay('a\nb', 'a\nB', 'a\nB');

    expect(result.hasConflicts).toBe(false);
    expect(resolveMerge(result, {})).toBe('a\nB');
  });

  it('reports a conflict when both sides change the same line differently', () => {
    const result = mergeThreeWay('a\nb\nc', 'a\nOURS\nc', 'a\nTHEIRS\nc');

    expect(result.hasConflicts).toBe(true);
    expect(result.conflicts).toHaveLength(1);
    expect(result.conflicts[0]).toMatchObject({
      base: ['b'],
      ours: ['OURS'],
      theirs: ['THEIRS'],
    });
    expect(resolveAll(result, 'ours')).toBe('a\nOURS\nc');
    expect(resolveAll(result, 'theirs')).toBe('a\nTHEIRS\nc');
  });

  it('conflicts on divergent insertions at the same position', () => {
    const result = mergeThreeWay('a\nb', 'a\nOURS\nb', 'a\nTHEIRS\nb');

    expect(result.hasConflicts).toBe(true);
    expect(result.conflicts[0].ours).toEqual(['OURS']);
    expect(result.conflicts[0].theirs).toEqual(['THEIRS']);
  });

  it('merges a deletion with an unrelated addition', () => {
    const result = mergeThreeWay('a\nb\nc', 'a\nc', 'a\nb\nc\nd');

    expect(result.hasConflicts).toBe(false);
    expect(resolveMerge(result, {})).toBe('a\nc\nd');
  });

  it('returns base content when neither side changed', () => {
    const result = mergeThreeWay('a\nb', 'a\nb', 'a\nb');

    expect(result.hasConflicts).toBe(false);
    expect(resolveMerge(result, {})).toBe('a\nb');
  });

  it('supports empty base documents', () => {
    const result = mergeThreeWay('', 'ours', 'theirs');

    expect(result.hasConflicts).toBe(true);
    expect(resolveAll(result, 'ours')).toBe('ours');
    expect(resolveAll(result, 'theirs')).toBe('theirs');
  });
});

describe('mergeTitles', () => {
  it('keeps ours when identical', () => {
    expect(mergeTitles('Base', 'Ours', 'Ours')).toBe('Ours');
  });

  it('takes the changed side', () => {
    expect(mergeTitles('Base', 'Ours', 'Base')).toBe('Ours');
    expect(mergeTitles('Base', 'Base', 'Theirs')).toBe('Theirs');
  });

  it('prefers ours when both changed', () => {
    expect(mergeTitles('Base', 'Ours', 'Theirs')).toBe('Ours');
  });
});
