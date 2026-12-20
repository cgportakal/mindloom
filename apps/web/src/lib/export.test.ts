import { describe, expect, it, vi } from 'vitest';
import {
  attachmentZipPath,
  exportTimestamp,
  exportZipName,
  fetchAllExportRows,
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


describe('fetchAllExportRows', () => {
  it('collects every page beyond the default page size', async () => {
    const allRows = Array.from({ length: 1500 }, (_, index) => ({ id: index + 1 }));
    const fetchPage = vi.fn(async (from: number, to: number) => ({
      data: allRows.slice(from, to + 1),
      error: null,
    }));

    const result = await fetchAllExportRows(fetchPage, 1000);

    expect(result.error).toBeNull();
    expect(result.data).toHaveLength(1500);
    expect(fetchPage).toHaveBeenCalledTimes(2);
    expect(fetchPage).toHaveBeenNthCalledWith(1, 0, 999);
    expect(fetchPage).toHaveBeenNthCalledWith(2, 1000, 1999);
  });

  it('returns an empty list for an empty page', async () => {
    const result = await fetchAllExportRows(async () => ({ data: [], error: null }), 1000);
    expect(result).toEqual({ data: [], error: null });
  });

  it('stops and returns the error when a page fails', async () => {
    const failure = new Error('query failed');
    const fetchPage = vi.fn(async () => ({ data: null, error: failure }));

    const result = await fetchAllExportRows(fetchPage, 1000);

    expect(result).toEqual({ data: null, error: failure });
    expect(fetchPage).toHaveBeenCalledTimes(1);
  });
});
