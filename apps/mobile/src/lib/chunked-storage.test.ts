import { describe, expect, it } from 'vitest';
import {
  createChunkedStorage,
  splitIntoChunks,
  type ChunkedKeyValueStore,
} from './chunked-storage';

interface MemoryStore extends ChunkedKeyValueStore {
  values: Map<string, string>;
}

function createMemoryStore(): MemoryStore {
  const values = new Map<string, string>();

  return {
    values,
    async getItem(key) {
      return values.get(key) ?? null;
    },
    async setItem(key, value) {
      values.set(key, value);
    },
    async removeItem(key) {
      values.delete(key);
    },
  };
}

describe('splitIntoChunks', () => {
  it('returns one empty chunk for an empty value', () => {
    expect(splitIntoChunks('', 4)).toEqual(['']);
  });

  it('splits by chunk size', () => {
    expect(splitIntoChunks('abcdefgh', 3)).toEqual(['abc', 'def', 'gh']);
  });

  it('does not split surrogate pairs', () => {
    const value = 'abc😀def';
    const chunks = splitIntoChunks(value, 4);

    expect(chunks).toEqual(['abc😀', 'def']);
    expect(chunks.join('')).toBe(value);
  });

  it('rejects invalid chunk sizes', () => {
    expect(() => splitIntoChunks('abc', 0)).toThrow('CHUNK_SIZE_INVALID');
    expect(() => splitIntoChunks('abc', 1.5)).toThrow('CHUNK_SIZE_INVALID');
  });
});

describe('createChunkedStorage', () => {
  it('round-trips small values through a single chunk', async () => {
    const store = createMemoryStore();
    const storage = createChunkedStorage(store, { keyPrefix: 'test.' });

    await storage.setItem('session', 'short');

    expect(await storage.getItem('session')).toBe('short');
    expect(store.values.get('test.session.0')).toBe('short');
    expect(store.values.get('test.session.count')).toBe('1');
  });

  it('round-trips values larger than the chunk size', async () => {
    const store = createMemoryStore();
    const storage = createChunkedStorage(store, { chunkSize: 4 });
    const value = '0123456789';

    await storage.setItem('session', value);

    expect(await storage.getItem('session')).toBe(value);
    expect(store.values.get('session.0')).toBe('0123');
    expect(store.values.get('session.count')).toBe('3');
  });

  it('round-trips unicode content', async () => {
    const store = createMemoryStore();
    const storage = createChunkedStorage(store, { chunkSize: 5 });
    const value = 'çğüşö😀🎯 MindLoom';

    await storage.setItem('session', value);

    expect(await storage.getItem('session')).toBe(value);
  });

  it('removes stale chunks when a shorter value overwrites a longer one', async () => {
    const store = createMemoryStore();
    const storage = createChunkedStorage(store, { chunkSize: 4 });

    await storage.setItem('session', '0123456789');
    await storage.setItem('session', 'ab');

    expect(await storage.getItem('session')).toBe('ab');
    expect(store.values.has('session.1')).toBe(false);
    expect(store.values.has('session.2')).toBe(false);
    expect(store.values.get('session.count')).toBe('1');
  });

  it('returns null for a missing key', async () => {
    const store = createMemoryStore();
    const storage = createChunkedStorage(store);

    expect(await storage.getItem('missing')).toBeNull();
  });

  it('returns null when a chunk is missing', async () => {
    const store = createMemoryStore();
    const storage = createChunkedStorage(store, { chunkSize: 2 });

    await storage.setItem('session', 'abcd');
    store.values.delete('session.1');

    expect(await storage.getItem('session')).toBeNull();
  });

  it('clears every chunk and the manifest on removeItem', async () => {
    const store = createMemoryStore();
    const storage = createChunkedStorage(store, { chunkSize: 2 });

    await storage.setItem('session', 'abcdef');
    await storage.removeItem('session');

    expect(await storage.getItem('session')).toBeNull();
    expect([...store.values.keys()]).toEqual([]);
  });
});
