import { describe, expect, it, vi } from 'vitest';
import type { EnqueueCaptureInput } from '../db/capture-queue';
import { saveSharedCaptureFlow } from './share-intent-flow';
import type { ShareCapturePlan } from './share-plan';

function idFactory(prefix = 'id'): () => string {
  let counter = 0;
  return () => {
    counter += 1;
    return `${prefix}-${counter}`;
  };
}

function baseDeps(plan: ShareCapturePlan, overrides: Partial<Parameters<typeof saveSharedCaptureFlow>[0]> = {}) {
  const enqueueCapture = vi.fn(async (_input: EnqueueCaptureInput) => undefined);
  const persistMediaFile = vi.fn(async (_sourceUri: string, _fileId: string) => ({
    uri: 'file:///mindloom/media/persisted.jpg',
    sizeBytes: 1234,
  }));

  return {
    enqueueCapture,
    persistMediaFile,
    deps: {
      userId: 'user-a',
      plan,
      enqueueCapture,
      persistMediaFile,
      nextId: idFactory(),
      nowIso: () => '2026-12-28T10:00:00.000Z',
      ...overrides,
    },
  };
}

describe('saveSharedCaptureFlow', () => {
  it('requires an authenticated user without consuming the shared content', async () => {
    const { deps, enqueueCapture, persistMediaFile } = baseDeps(
      { text: 'Paylaşılan metin', images: [] },
      { userId: null },
    );

    const result = await saveSharedCaptureFlow(deps);

    expect(result).toEqual({ ok: false, code: 'AUTH_REQUIRED' });
    expect(enqueueCapture).not.toHaveBeenCalled();
    expect(persistMediaFile).not.toHaveBeenCalled();
  });

  it('completes an empty share without saving anything', async () => {
    const { deps, enqueueCapture } = baseDeps({ text: null, images: [] });

    await expect(saveSharedCaptureFlow(deps)).resolves.toEqual({ ok: true });
    expect(enqueueCapture).not.toHaveBeenCalled();
  });

  it('saves shared text under the active user', async () => {
    const { deps, enqueueCapture } = baseDeps({ text: 'Paylaşılan metin', images: [] });

    await expect(saveSharedCaptureFlow(deps)).resolves.toEqual({ ok: true });

    expect(enqueueCapture).toHaveBeenCalledTimes(1);
    expect(enqueueCapture).toHaveBeenCalledWith({
      clientMutationId: 'id-1',
      userId: 'user-a',
      text: 'Paylaşılan metin',
      locale: 'tr',
      captureSource: 'mobile_quick',
      capturedAt: '2026-12-28T10:00:00.000Z',
    });
  });

  it('uses the active locale for shared captures', async () => {
    const { deps, enqueueCapture } = baseDeps(
      { text: 'Shared text', images: [] },
      { locale: 'en' },
    );

    await expect(saveSharedCaptureFlow(deps)).resolves.toEqual({ ok: true });

    expect(enqueueCapture).toHaveBeenCalledWith(
      expect.objectContaining({ locale: 'en', text: 'Shared text' }),
    );
  });

  it('returns a failure result when enqueue rejects so the caller keeps the intent', async () => {
    const { deps, enqueueCapture } = baseDeps(
      { text: 'Kaybolmamalı', images: [] },
      {},
    );
    enqueueCapture.mockRejectedValueOnce(new Error('QUEUE_INSERT_FAILED'));

    await expect(saveSharedCaptureFlow(deps)).resolves.toEqual({
      ok: false,
      code: 'SHARE_CAPTURE_FAILED',
    });
    expect(enqueueCapture).toHaveBeenCalledTimes(1);
  });

  it('persists each shared image and enqueues captures with stable identifiers', async () => {
    const plan: ShareCapturePlan = {
      text: null,
      images: [
        {
          path: 'file:///share/one.jpg',
          mimeType: 'image/jpeg',
          size: 1000,
          width: 800,
          height: 600,
          caption: 'birinci',
        },
        {
          path: 'file:///share/two.jpg',
          mimeType: 'image/jpeg',
          size: 2000,
          width: 1024,
          height: 768,
          caption: 'ikinci',
        },
      ],
    };
    const { deps, enqueueCapture, persistMediaFile } = baseDeps(plan);
    enqueueCapture.mockResolvedValue(undefined);

    await expect(saveSharedCaptureFlow(deps)).resolves.toEqual({ ok: true });

    expect(persistMediaFile).toHaveBeenNthCalledWith(1, 'file:///share/one.jpg', 'id-1');
    expect(persistMediaFile).toHaveBeenNthCalledWith(2, 'file:///share/two.jpg', 'id-3');
    expect(enqueueCapture).toHaveBeenCalledTimes(2);
    expect(enqueueCapture).toHaveBeenNthCalledWith(1, {
      clientMutationId: 'id-2',
      userId: 'user-a',
      text: 'birinci',
      locale: 'tr',
      captureSource: 'mobile_quick',
      capturedAt: '2026-12-28T10:00:00.000Z',
      captureKind: 'image',
      mediaUri: 'file:///mindloom/media/persisted.jpg',
      mediaMimeType: 'image/jpeg',
      mediaSizeBytes: 1000,
      mediaWidth: 800,
      mediaHeight: 600,
    });
    expect(enqueueCapture).toHaveBeenNthCalledWith(2, {
      clientMutationId: 'id-4',
      userId: 'user-a',
      text: 'ikinci',
      locale: 'tr',
      captureSource: 'mobile_quick',
      capturedAt: '2026-12-28T10:00:00.000Z',
      captureKind: 'image',
      mediaUri: 'file:///mindloom/media/persisted.jpg',
      mediaMimeType: 'image/jpeg',
      mediaSizeBytes: 2000,
      mediaWidth: 1024,
      mediaHeight: 768,
    });
  });

  it('returns a failure result when media persistence fails mid-share', async () => {
    const plan: ShareCapturePlan = {
      text: null,
      images: [
        {
          path: 'file:///share/one.jpg',
          mimeType: 'image/jpeg',
          size: 500,
          width: null,
          height: null,
          caption: '',
        },
        {
          path: 'file:///share/missing.jpg',
          mimeType: 'image/jpeg',
          size: 600,
          width: null,
          height: null,
          caption: 'eksik',
        },
      ],
    };
    const { deps, enqueueCapture, persistMediaFile } = baseDeps(plan);
    persistMediaFile.mockResolvedValueOnce({
      uri: 'file:///mindloom/media/one.jpg',
      sizeBytes: 500,
    });
    persistMediaFile.mockRejectedValueOnce(new Error('MEDIA_FILE_MISSING'));

    await expect(saveSharedCaptureFlow(deps)).resolves.toEqual({
      ok: false,
      code: 'SHARE_CAPTURE_FAILED',
    });
    expect(enqueueCapture).toHaveBeenCalledTimes(1);
    expect(persistMediaFile).toHaveBeenCalledTimes(2);
  });

  it('deletes a freshly persisted image when enqueue fails, keeping earlier enqueued images', async () => {
    const plan: ShareCapturePlan = {
      text: null,
      images: [
        {
          path: 'file:///share/one.jpg',
          mimeType: 'image/jpeg',
          size: 500,
          width: null,
          height: null,
          caption: 'birinci',
        },
        {
          path: 'file:///share/two.jpg',
          mimeType: 'image/jpeg',
          size: 600,
          width: null,
          height: null,
          caption: 'ikinci',
        },
      ],
    };
    const removeMediaFile = vi.fn(async () => true);
    const { deps, enqueueCapture, persistMediaFile } = baseDeps(plan, { removeMediaFile });
    persistMediaFile
      .mockResolvedValueOnce({ uri: 'file:///mindloom-media/one.jpg', sizeBytes: 500 })
      .mockResolvedValueOnce({ uri: 'file:///mindloom-media/two.jpg', sizeBytes: 600 });
    enqueueCapture
      .mockResolvedValueOnce(undefined)
      .mockRejectedValueOnce(new Error('QUEUE_INSERT_FAILED'));

    await expect(saveSharedCaptureFlow(deps)).resolves.toEqual({
      ok: false,
      code: 'SHARE_CAPTURE_FAILED',
    });
    expect(removeMediaFile).toHaveBeenCalledTimes(1);
    expect(removeMediaFile).toHaveBeenCalledWith('file:///mindloom-media/two.jpg');
  });
});
