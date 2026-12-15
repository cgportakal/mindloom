import { describe, expect, it } from 'vitest';
import {
  MAX_VIDEO_UPLOAD_BYTES,
  buildVideoStoragePath,
  validateVideoUpload,
  videoExtensionForMime,
  videoMimeForUpload,
} from './video-upload';

describe('videoMimeForUpload', () => {
  it('maps supported MIME types and falls back to the extension', () => {
    expect(videoMimeForUpload('klip.mp4', 'video/mp4')).toBe('video/mp4');
    expect(videoMimeForUpload('ekran.webm', 'video/webm')).toBe('video/webm');
    expect(videoMimeForUpload('tatil.MOV', 'application/octet-stream')).toBe('video/quicktime');
    expect(videoMimeForUpload('kisa.m4v', null)).toBe('video/x-m4v');
    expect(videoMimeForUpload('resim.png', 'image/png')).toBeNull();
  });

  it('maps MIME types to extensions', () => {
    expect(videoExtensionForMime('video/mp4')).toBe('.mp4');
    expect(videoExtensionForMime('VIDEO/WEBM')).toBe('.webm');
    expect(videoExtensionForMime('video/ogg')).toBeNull();
  });
});

describe('validateVideoUpload', () => {
  it('accepts supported videos', () => {
    expect(
      validateVideoUpload({
        fileName: 'klip.mp4',
        mimeType: 'video/mp4',
        sizeBytes: 1024,
      }),
    ).toEqual({ ok: true, mimeType: 'video/mp4', extension: '.mp4' });
  });

  it('rejects oversized and unsupported files', () => {
    expect(
      validateVideoUpload({
        fileName: 'buyuk.mp4',
        mimeType: 'video/mp4',
        sizeBytes: MAX_VIDEO_UPLOAD_BYTES + 1,
      }),
    ).toEqual({ ok: false, code: 'VIDEO_TOO_LARGE' });

    expect(
      validateVideoUpload({
        fileName: 'resim.png',
        mimeType: 'image/png',
        sizeBytes: 1024,
      }),
    ).toEqual({ ok: false, code: 'UNSUPPORTED_VIDEO' });
  });
});

describe('buildVideoStoragePath', () => {
  it('builds the capture path contract', () => {
    expect(
      buildVideoStoragePath({
        workspaceId: 'ws-1',
        nodeId: 'node-1',
        clientMutationId: 'mutation-1',
        extension: 'MP4',
      }),
    ).toBe('ws-1/node-1/mutation-1.mp4');
  });
});
