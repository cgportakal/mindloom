import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => {
  const files = new Map<string, { size: number }>();
  const directories = new Set<string>();
  return { files, directories };
});

vi.mock('expo-file-system/legacy', () => ({
  documentDirectory: 'file:///docs/',
  getInfoAsync: vi.fn(async (uri: string) => {
    const file = h.files.get(uri);
    if (file) {
      return { exists: true, size: file.size, uri, isDirectory: false };
    }
    if (h.directories.has(uri)) {
      return { exists: true, uri, isDirectory: true };
    }
    return { exists: false, uri, isDirectory: false };
  }),
  makeDirectoryAsync: vi.fn(async (uri: string) => {
    h.directories.add(uri);
  }),
  deleteAsync: vi.fn(async (uri: string) => {
    h.files.delete(uri);
  }),
  copyAsync: vi.fn(async ({ from, to }: { from: string; to: string }) => {
    const source = h.files.get(from);
    if (!source) {
      throw new Error('SOURCE_MISSING');
    }
    h.files.set(to, { size: source.size });
  }),
  readDirectoryAsync: vi.fn(async (uri: string) =>
    [...h.files.keys()]
      .filter((key) => key.startsWith(uri))
      .map((key) => key.slice(uri.length))
      .filter((name) => !name.includes('/')),
  ),
}));

import {
  MEDIA_DIRECTORY,
  isManagedMediaUri,
  persistMediaFile,
  removePersistedMediaFile,
  sweepOrphanMediaFiles,
} from './media-files';

describe('managed capture media files', () => {
  beforeEach(() => {
    h.files.clear();
    h.directories.clear();
    h.files.set('file:///camera/source.jpg', { size: 1200 });
  });

  it('rejects oversized source files before copying them', async () => {
    await expect(
      persistMediaFile('file:///camera/source.jpg', 'capture-1', { maxBytes: 1000 }),
    ).rejects.toThrow('MEDIA_TOO_LARGE');

    expect(h.files.has(`${MEDIA_DIRECTORY}capture-1.jpg`)).toBe(false);
  });

  it('persists media inside the managed directory and deletes only managed URIs', async () => {
    const persisted = await persistMediaFile('file:///camera/source.jpg', 'capture-1', {
      maxBytes: 2000,
    });
    expect(persisted.uri).toBe(`${MEDIA_DIRECTORY}capture-1.jpg`);
    expect(persisted.sizeBytes).toBe(1200);
    expect(await removePersistedMediaFile(persisted.uri)).toBe(true);
    expect(h.files.has(persisted.uri)).toBe(false);
    expect(await removePersistedMediaFile('file:///camera/source.jpg')).toBe(false);
    expect(h.files.has('file:///camera/source.jpg')).toBe(true);
    expect(isManagedMediaUri(`${MEDIA_DIRECTORY}../secret.jpg`)).toBe(false);
  });

  it('sweeps files that are not referenced by any capture row', async () => {
    h.directories.add(MEDIA_DIRECTORY);
    const kept = `${MEDIA_DIRECTORY}kept.jpg`;
    const orphan = `${MEDIA_DIRECTORY}orphan.jpg`;
    h.files.set(kept, { size: 10 });
    h.files.set(orphan, { size: 20 });

    const removed = await sweepOrphanMediaFiles([kept]);

    expect(removed).toBe(1);
    expect(h.files.has(kept)).toBe(true);
    expect(h.files.has(orphan)).toBe(false);
  });
});
