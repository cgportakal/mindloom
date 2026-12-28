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

    const targets = [
      ...Array.from({ length: 5 }, (_, index) => ({
        bucketId: 'audio-notes',
        storagePath: `audio/${index}.m4a`,
      })),
      { bucketId: 'audio-notes', storagePath: 'audio/0.m4a' },
      { bucketId: 'visual-captures', storagePath: 'image/1.jpg' },
    ];

    const result = await resolveSignedUrls(targets, sign, { batchSize: 2, concurrency: 2 });

    expect(sign).toHaveBeenCalledTimes(4);
    expect(calls.filter((call) => call.bucket === 'audio-notes')).toHaveLength(3);
    expect(calls.every((call) => call.paths.length <= 2)).toBe(true);
    expect(maxActive).toBe(2);
    expect(result.get(signedUrlKey('audio-notes', 'audio/0.m4a'))).toBe(
      'https://signed/audio-notes/audio/0.m4a',
    );
    expect(result.get(signedUrlKey('visual-captures', 'image/1.jpg'))).toBe(
      'https://signed/visual-captures/image/1.jpg',
    );
  });

  it('ignores failed batches and leaves their paths unsigned', async () => {
    const sign = vi.fn(async (_bucket: string, paths: string[]) => {
      if (paths.includes('broken')) {
        throw new Error('SIGN_FAILED');
      }
      return paths.map((path) => ({ path, signedUrl: `https://signed/${path}` }));
    });

    const result = await resolveSignedUrls(
      [
        { bucketId: 'documents', storagePath: 'ok' },
        { bucketId: 'documents', storagePath: 'broken' },
      ],
      sign,
      { batchSize: 1, concurrency: 1 },
    );

    expect(result.get(signedUrlKey('documents', 'ok'))).toBe('https://signed/ok');
    expect(result.has(signedUrlKey('documents', 'broken'))).toBe(false);
  });
});
