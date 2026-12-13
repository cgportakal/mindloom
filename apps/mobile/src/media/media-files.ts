import * as FileSystem from 'expo-file-system/legacy';

export interface PersistedMedia {
  uri: string;
  sizeBytes: number;
  extension: string;
}

const MEDIA_DIRECTORY = `${FileSystem.documentDirectory ?? ''}mindloom-media/`;

function extensionFromUri(uri: string): string {
  const clean = uri.split('?')[0]?.split('#')[0] ?? '';
  const match = /\.([a-z0-9]{1,8})$/i.exec(clean);
  return match ? `.${match[1].toLowerCase()}` : '';
}

export async function persistMediaFile(
  sourceUri: string,
  fileId: string,
): Promise<PersistedMedia> {
  const sourceInfo = await FileSystem.getInfoAsync(sourceUri);
  if (!sourceInfo.exists) {
    throw new Error('MEDIA_FILE_MISSING');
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

  return {
    uri: destination,
    sizeBytes: copied.size ?? sourceInfo.size ?? 0,
    extension,
  };
}
