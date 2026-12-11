import { describe, expect, it } from 'vitest';
import { computeVersionStats, versionLabel } from './versioning';

describe('versionLabel', () => {
  it('formats version numbers', () => {
    expect(versionLabel(1)).toBe('v1');
    expect(versionLabel(42)).toBe('v42');
  });
});

describe('computeVersionStats', () => {
  it('reports no changes for identical snapshots', () => {
    expect(
      computeVersionStats(
        { title: 'Aynı', content: 'bir\niki' },
        { title: 'Aynı', content: 'bir\niki' },
      ),
    ).toEqual({ titleChanged: false, linesAdded: 0, linesRemoved: 0 });
  });

  it('detects a title-only change', () => {
    expect(
      computeVersionStats(
        { title: 'Eski', content: 'içerik' },
        { title: 'Yeni', content: 'içerik' },
      ),
    ).toEqual({ titleChanged: true, linesAdded: 0, linesRemoved: 0 });
  });

  it('counts added lines', () => {
    expect(
      computeVersionStats(
        { title: 'A', content: 'bir' },
        { title: 'A', content: 'bir\niki\nüç' },
      ),
    ).toEqual({ titleChanged: false, linesAdded: 2, linesRemoved: 0 });
  });

  it('counts removed lines', () => {
    expect(
      computeVersionStats(
        { title: 'A', content: 'bir\niki\nüç' },
        { title: 'A', content: 'bir' },
      ),
    ).toEqual({ titleChanged: false, linesAdded: 0, linesRemoved: 2 });
  });

  it('counts a replaced line as one addition and one removal', () => {
    expect(
      computeVersionStats(
        { title: 'A', content: 'bir\niki' },
        { title: 'A', content: 'bir\ndeğişti' },
      ),
    ).toEqual({ titleChanged: false, linesAdded: 1, linesRemoved: 1 });
  });

  it('handles empty documents and CRLF line endings', () => {
    expect(
      computeVersionStats({ title: '', content: '' }, { title: '', content: 'a\r\nb\r\n' }),
    ).toEqual({ titleChanged: false, linesAdded: 2, linesRemoved: 0 });
  });
});
