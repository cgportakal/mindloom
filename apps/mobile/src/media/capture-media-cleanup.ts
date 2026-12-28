import {
  clearSyncedCaptures,
  getCapture,
  listQueuedMediaUris,
  listSyncedMediaUris,
  removeCapture,
} from '../db/capture-queue';
import { removePersistedMediaFile, sweepOrphanMediaFiles } from './media-files';

export async function discardCaptureWithMedia(
  userId: string,
  clientMutationId: string,
): Promise<boolean> {
  const capture = await getCapture(userId, clientMutationId);
  const removed = await removeCapture(userId, clientMutationId);
  if (removed && capture?.mediaUri) {
    await removePersistedMediaFile(capture.mediaUri);
  }
  return removed;
}

export async function clearSyncedCapturesWithMedia(userId: string): Promise<number> {
  const mediaUris = await listSyncedMediaUris(userId);
  const removed = await clearSyncedCaptures(userId);
  await Promise.all(mediaUris.map((uri) => removePersistedMediaFile(uri)));
  return removed;
}

/**
 * Startup sweep: keep files referenced by any capture row for any local
 * account and delete everything else left by crashes, old app versions or
 * interrupted replacements.
 */
export async function cleanupOrphanCaptureMedia(): Promise<number> {
  const referenced = await listQueuedMediaUris();
  return sweepOrphanMediaFiles(referenced);
}
