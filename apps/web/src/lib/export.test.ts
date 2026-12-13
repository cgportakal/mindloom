import { describe, expect, it } from 'vitest';
import {
  attachmentZipPath,
  exportTimestamp,
  exportZipName,
  ideaFolderName,
  safeEntryName,
  slugifyTitle,
  timelineEntryFileName,
} from './export';

describe('slugifyTitle', () => {
  it('transliterates Turkish characters and normalizes punctuation', () => {
    expect(slugifyTitle('Kadıköy’de Vegan Kafe Açma Fikri!', 'abc')).toBe(
      'kadikoy-de-vegan-kafe-acma-fikri',
    );
  });

  it('falls back to the id when the title is empty', () => {
    expect(slugifyTitle('   ', '0190a3b4-5c6d')).toBe('0190a3b4');
  });

  it('truncates long titles without trailing dashes', () => {
    const slug = slugifyTitle('a'.repeat(60), 'id');
    expect(slug.length).toBeLessThanOrEqual(40);
    expect(slug.endsWith('-')).toBe(false);
  });
});

describe('ideaFolderName', () => {
  it('combines slug and short id', () => {
    expect(ideaFolderName('Kafe fikri', '0190a3b4-5c6d-7e8f')).toBe('kafe-fikri-0190a3b4');
  });
});

describe('safeEntryName / attachmentZipPath', () => {
  it('strips characters Windows cannot extract', () => {
    expect(safeEntryName('tg:777001:3.jpg')).toBe('tg-777001-3.jpg');
  });

  it('keeps bucket and sanitized folders', () => {
    expect(attachmentZipPath('visual-captures', 'ws/node/tg:1:2.png')).toBe(
      'files/visual-captures/ws/node/tg-1-2.png',
    );
  });
});

describe('export naming', () => {
  const date = new Date('2026-12-13T18:05:00.000Z');

  it('formats the timestamp and zip name', () => {
    expect(exportTimestamp(date)).toBe('20261213-1805');
    expect(exportZipName(date)).toBe('mindloom-export-20261213-1805.zip');
  });

  it('builds timeline file names', () => {
    expect(
      timelineEntryFileName('2026-12-13T18:05:00.123Z', 'voice_memo', '0190a3b4-5c6d-7e8f'),
    ).toBe('2026-12-13T18-05-00-123Z-voice_memo-0190a3b4.md');
  });
});
