import { describe, expect, it, vi } from 'vitest';
import { resolveSignedUrls, signedUrlKey } from './signed-urls';

describe('resolveSignedUrls', () => {
  it('batches per bucket with bounded concurrency and deduplicates paths', async () => {
    const calls: Array<{ bucket: string; paths: string[] }> = [];
    let active = 0;
    let maxActive = 0;

    const sign = vi.fn(async (bucket: string, paths: string[]) => {
      calls.push({ bucket, paths });
      active += 1;
      maxActive = Math.max(maxActive, active);
      await new Promise((resolve) => setTimeout(resolve, 5));
      active -= 1;
      return paths.map((path) => ({ path, signedUrl: `https://signed/${bucket}/${path}` }));
    });

    const result = await resolveSignedUrls(
      [
        ...Array.from({ length: 5 }, (_, index) => ({
          bucketId: 'visual-captures',
          storagePath: `images/${index}.webp`,
        })),
        { bucketId: 'visual-captures', storagePath: 'images/0.webp' },
        { bucketId: 'documents', storagePath: 'docs/a.pdf' },
      ],
      sign,
      { batchSize: 2, concurrency: 2 },
    );

    expect(sign).toHaveBeenCalledTimes(4);
    expect(calls.filter((call) => call.bucket === 'visual-captures')).toHaveLength(3);
    expect(calls.every((call) => call.paths.length <= 2)).toBe(true);
    expect(maxActive).toBe(2);
    expect(result.get(signedUrlKey('visual-captures', 'images/0.webp'))).toBe(
      'https://signed/visual-captures/images/0.webp',
    );
    expect(result.get(signedUrlKey('documents', 'docs/a.pdf'))).toBe(
      'https://signed/documents/docs/a.pdf',
    );
  });

  it('skips incomplete rows and failed rows without failing complete rows', async () => {
    const result = await resolveSignedUrls(
      [
        { bucketId: 'documents', storagePath: 'ok' },
        { bucketId: 'documents', storagePath: 'broken' },
        { bucketId: '', storagePath: 'ignored' },
      ],
      async (_bucket, paths) =>
        paths.map((path) =>
          path === 'broken'
            ? { path, signedUrl: null, error: 'not found' }
            : { path, signedUrl: `https://signed/${path}` },
        ),
      { batchSize: 10 },
    );

    expect(result.get(signedUrlKey('documents', 'ok'))).toBe('https://signed/ok');
    expect(result.has(signedUrlKey('documents', 'broken'))).toBe(false);
  });
});
