import { beforeEach, describe, expect, it, vi } from 'vitest';

const h = vi.hoisted(() => ({
  getCapture: vi.fn(),
  removeCapture: vi.fn(),
  clearSyncedCaptures: vi.fn(),
  listSyncedMediaUris: vi.fn(),
  listQueuedMediaUris: vi.fn(),
  removePersistedMediaFile: vi.fn(),
  sweepOrphanMediaFiles: vi.fn(),
}));

vi.mock('../db/capture-queue', () => ({
  getCapture: h.getCapture,
  removeCapture: h.removeCapture,
  clearSyncedCaptures: h.clearSyncedCaptures,
  listSyncedMediaUris: h.listSyncedMediaUris,
  listQueuedMediaUris: h.listQueuedMediaUris,
}));
vi.mock('./media-files', () => ({
  removePersistedMediaFile: h.removePersistedMediaFile,
  sweepOrphanMediaFiles: h.sweepOrphanMediaFiles,
}));

import {
  cleanupOrphanCaptureMedia,
  clearSyncedCapturesWithMedia,
  discardCaptureWithMedia,
} from './capture-media-cleanup';

describe('capture media cleanup', () => {
  beforeEach(() => {
    Object.values(h).forEach((fn) => fn.mockReset());
    h.removePersistedMediaFile.mockResolvedValue(true);
    h.sweepOrphanMediaFiles.mockResolvedValue(2);
  });

  it('removes the queued row first, then its managed media file', async () => {
    h.getCapture.mockResolvedValue({ mediaUri: 'file:///docs/mindloom-media/a.jpg' });
    h.removeCapture.mockResolvedValue(true);

    await expect(discardCaptureWithMedia('user-a', 'cap-a')).resolves.toBe(true);

    expect(h.removeCapture).toHaveBeenCalledWith('user-a', 'cap-a');
    expect(h.removePersistedMediaFile).toHaveBeenCalledWith(
      'file:///docs/mindloom-media/a.jpg',
    );
  });

  it('does not delete media when the queue row could not be removed', async () => {
    h.getCapture.mockResolvedValue({ mediaUri: 'file:///docs/mindloom-media/a.jpg' });
    h.removeCapture.mockResolvedValue(false);

    await expect(discardCaptureWithMedia('user-a', 'cap-a')).resolves.toBe(false);
    expect(h.removePersistedMediaFile).not.toHaveBeenCalled();
  });

  it('clears synced rows and deletes every media URI they referenced', async () => {
    h.listSyncedMediaUris.mockResolvedValue([
      'file:///docs/mindloom-media/a.jpg',
      'file:///docs/mindloom-media/b.m4a',
    ]);
    h.clearSyncedCaptures.mockResolvedValue(2);

    await expect(clearSyncedCapturesWithMedia('user-a')).resolves.toBe(2);

    expect(h.clearSyncedCaptures).toHaveBeenCalledWith('user-a');
    expect(h.removePersistedMediaFile).toHaveBeenCalledTimes(2);
  });

  it('sweeps orphan files using every URI still referenced by queued rows', async () => {
    h.listQueuedMediaUris.mockResolvedValue(['file:///docs/mindloom-media/keep.jpg']);

    await expect(cleanupOrphanCaptureMedia()).resolves.toBe(2);

    expect(h.sweepOrphanMediaFiles).toHaveBeenCalledWith([
      'file:///docs/mindloom-media/keep.jpg',
    ]);
  });
});
