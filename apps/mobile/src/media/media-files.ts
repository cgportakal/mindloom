import { Directory, File, Paths } from 'expo-file-system';

export interface PersistedMedia {
  uri: string;
  sizeBytes: number;
  extension: string;
}

const MEDIA_DIRECTORY = 'mindloom-media';

export async function persistMediaFile(
  sourceUri: string,
  fileId: string,
): Promise<PersistedMedia> {
  const source = new File(sourceUri);
  if (!source.exists) {
    throw new Error('MEDIA_FILE_MISSING');
  }

  const directory = new Directory(Paths.document, MEDIA_DIRECTORY);
  directory.create({ idempotent: true, intermediates: true });

  const extension = source.extension || '';
  const destination = new File(directory, `${fileId}${extension}`);

  if (destination.exists) {
    destination.delete();
  }

  await source.copy(destination);

  return {
    uri: destination.uri,
    sizeBytes: destination.size,
    extension,
  };
}
