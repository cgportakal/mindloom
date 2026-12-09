export interface ChunkedKeyValueStore {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export interface ChunkedStorageOptions {
  chunkSize?: number;
  keyPrefix?: string;
}

export const DEFAULT_CHUNK_SIZE = 1800;

export function splitIntoChunks(value: string, chunkSize = DEFAULT_CHUNK_SIZE): string[] {
  if (!Number.isInteger(chunkSize) || chunkSize < 1) {
    throw new Error('CHUNK_SIZE_INVALID');
  }

  const chunks: string[] = [];
  for (let index = 0; index < value.length; ) {
    let end = Math.min(index + chunkSize, value.length);
    const lastCodeUnit = value.charCodeAt(end - 1);

    // Never split a UTF-16 surrogate pair across two stored chunks.
    if (end < value.length && lastCodeUnit >= 0xd800 && lastCodeUnit <= 0xdbff) {
      end += 1;
    }

    chunks.push(value.slice(index, end));
    index = end;
  }

  // Preserve empty values as one empty chunk so a stored empty string stays
  // distinguishable from a missing key.
  return chunks.length > 0 ? chunks : [''];
}

export function createChunkedStorage(
  store: ChunkedKeyValueStore,
  options: ChunkedStorageOptions = {},
): ChunkedKeyValueStore {
  const chunkSize = options.chunkSize ?? DEFAULT_CHUNK_SIZE;
  const keyPrefix = options.keyPrefix ?? '';
  const countKey = (key: string) => `${keyPrefix}${key}.count`;
  const partKey = (key: string, index: number) => `${keyPrefix}${key}.${index}`;

  async function removeAllParts(key: string): Promise<void> {
    const manifest = await store.getItem(countKey(key));
    const parsedCount = manifest === null ? 0 : Number.parseInt(manifest, 10);
    const partCount = Number.isFinite(parsedCount) && parsedCount > 0 ? parsedCount : 0;

    await Promise.all([
      ...Array.from({ length: partCount }, (_, index) => store.removeItem(partKey(key, index))),
      // Cover a partially written first chunk even when the manifest is absent.
      store.removeItem(partKey(key, 0)),
      store.removeItem(countKey(key)),
    ]);
  }

  return {
    async getItem(key) {
      const manifest = await store.getItem(countKey(key));
      if (manifest === null) {
        return null;
      }

      const partCount = Number.parseInt(manifest, 10);
      if (!Number.isFinite(partCount) || partCount < 1) {
        return null;
      }

      const parts = await Promise.all(
        Array.from({ length: partCount }, (_, index) => store.getItem(partKey(key, index))),
      );

      if (parts.some((part) => part === null)) {
        // Partial write or corrupted manifest: behave like a missing session.
        return null;
      }

      return parts.join('');
    },

    async setItem(key, value) {
      await removeAllParts(key);
      const chunks = splitIntoChunks(value, chunkSize);

      await Promise.all(
        chunks.map((chunk, index) => store.setItem(partKey(key, index), chunk)),
      );
      // Write the manifest last so an interrupted write never exposes a partial value.
      await store.setItem(countKey(key), String(chunks.length));
    },

    async removeItem(key) {
      await removeAllParts(key);
    },
  };
}
