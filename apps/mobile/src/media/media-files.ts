import * as FileSystem from 'expo-file-system/legacy';

export interface PersistedMedia {
  uri: string;
  sizeBytes: number;
  extension: string;
}

export interface PersistMediaOptions {
  maxBytes?: number;
}

export const MEDIA_DIRECTORY = `${FileSystem.documentDirectory ?? ''}mindloom-media/`;

function extensionFromUri(uri: string): string {
  const clean = uri.split('?')[0]?.split('#')[0] ?? '';
  const match = /\.([a-z0-9]{1,8})$/i.exec(clean);
  return match ? `.${match[1].toLowerCase()}` : '';
}

export function isManagedMediaUri(uri: string | null | undefined): boolean {
  if (!uri || !FileSystem.documentDirectory) {
    return false;
  }
  if (!uri.startsWith(MEDIA_DIRECTORY)) {
    return false;
  }
  const name = uri.slice(MEDIA_DIRECTORY.length);
  return Boolean(name) && !name.includes('/') && !name.includes('\\') && name !== '.' && name !== '..';
}

export async function persistMediaFile(
  sourceUri: string,
  fileId: string,
  options: PersistMediaOptions = {},
): Promise<PersistedMedia> {
  const sourceInfo = await FileSystem.getInfoAsync(sourceUri);
  if (!sourceInfo.exists) {
    throw new Error('MEDIA_FILE_MISSING');
  }

  if (
    typeof options.maxBytes === 'number' &&
    typeof sourceInfo.size === 'number' &&
    sourceInfo.size > options.maxBytes
  ) {
    throw new Error('MEDIA_TOO_LARGE');
  }

  await FileSystem.makeDirectoryAsync(MEDIA_DIRECTORY, { intermediates: true });

  const extension = extensionFromUri(sourceUri);
  const destination = `${MEDIA_DIRECTORY}${fileId}${extension}`;
  const existing = await FileSystem.getInfoAsync(destination);

  if (existing.exists) {
    await FileSystem.deleteAsync(destination, { idempotent: true });
  }

  await FileSystem.copyAsync({ from: sourceUri, to: destination });

  const copied = await FileSystem.getInfoAsync(destination);
  if (!copied.exists) {
    throw new Error('MEDIA_COPY_FAILED');
  }

  const sizeBytes = copied.size ?? sourceInfo.size ?? 0;
  if (typeof options.maxBytes === 'number' && sizeBytes > options.maxBytes) {
    await FileSystem.deleteAsync(destination, { idempotent: true });
    throw new Error('MEDIA_TOO_LARGE');
  }

  return {
    uri: destination,
    sizeBytes,
    extension,
  };
}

/**
 * Deletes a file created by persistMediaFile. Unmanaged URIs (camera cache,
 * picker sources, remote URLs) are never touched.
 */
export async function removePersistedMediaFile(uri: string | null | undefined): Promise<boolean> {
  if (!isManagedMediaUri(uri) || !uri) {
    return false;
  }

  try {
    const info = await FileSystem.getInfoAsync(uri);
    if (info.exists) {
      await FileSystem.deleteAsync(uri, { idempotent: true });
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Removes files in the managed media directory that are not referenced by a
 * queued/synced capture row. Safe to call on every session start.
 */
export async function sweepOrphanMediaFiles(
  referencedUris: Iterable<string>,
): Promise<number> {
  if (!FileSystem.documentDirectory) {
    return 0;
  }

  const directoryInfo = await FileSystem.getInfoAsync(MEDIA_DIRECTORY);
  if (!directoryInfo.exists) {
    return 0;
  }

  const referenced = new Set(referencedUris);
  let removed = 0;
  let names: string[];
  try {
    names = await FileSystem.readDirectoryAsync(MEDIA_DIRECTORY);
  } catch {
    return 0;
  }

  for (const name of names) {
    const uri = `${MEDIA_DIRECTORY}${name}`;
    if (referenced.has(uri)) {
      continue;
    }
    try {
      await FileSystem.deleteAsync(uri, { idempotent: true });
      removed += 1;
    } catch {
      // Best effort: a later startup sweep will retry.
    }
  }

  return removed;
}
