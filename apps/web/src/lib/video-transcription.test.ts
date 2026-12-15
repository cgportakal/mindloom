import { afterEach, describe, expect, it } from 'vitest';
import { MAX_VIDEO_UPLOAD_BYTES } from './video-upload';
import {
  VideoExtractionError,
  buildFfmpegAudioArgs,
  extractAudioFromVideo,
  isVideoMimeType,
  resolveFfmpegBinary,
} from './video-transcription';

const originalFfmpegPath = process.env.FFMPEG_PATH;

afterEach(() => {
  if (originalFfmpegPath === undefined) {
    delete process.env.FFMPEG_PATH;
  } else {
    process.env.FFMPEG_PATH = originalFfmpegPath;
  }
});

describe('isVideoMimeType', () => {
  it('recognizes video MIME types case-insensitively', () => {
    expect(isVideoMimeType('video/mp4')).toBe(true);
    expect(isVideoMimeType(' VIDEO/WEBM ')).toBe(true);
    expect(isVideoMimeType('audio/mp4')).toBe(false);
    expect(isVideoMimeType(null)).toBe(false);
  });
});

describe('resolveFfmpegBinary', () => {
  it('prefers an explicit FFMPEG_PATH override', () => {
    expect(
      resolveFfmpegBinary({ FFMPEG_PATH: ' C:/tools/ffmpeg.exe ' }, () => false, 'win32'),
    ).toBe('C:/tools/ffmpeg.exe');
  });

  it('auto-detects per-user Windows installs and common POSIX paths', () => {
    expect(
      resolveFfmpegBinary(
        { LOCALAPPDATA: 'C:\\Users\\dev\\AppData\\Local' },
        (candidate) =>
          candidate === 'C:\\Users\\dev\\AppData\\Local\\Programs\\ffmpeg\\bin\\ffmpeg.exe',
        'win32',
      ),
    ).toBe('C:\\Users\\dev\\AppData\\Local\\Programs\\ffmpeg\\bin\\ffmpeg.exe');

    expect(resolveFfmpegBinary({}, () => true, 'linux')).toBe('/usr/bin/ffmpeg');
    expect(resolveFfmpegBinary({}, () => false, 'linux')).toBe('ffmpeg');
  });
});

describe('buildFfmpegAudioArgs', () => {
  it('extracts mono 16 kHz AAC audio without video', () => {
    const args = buildFfmpegAudioArgs('input.mp4', 'audio.m4a');
    expect(args).toContain('-vn');
    expect(args).toContain('-ac');
    expect(args[args.indexOf('-ac') + 1]).toBe('1');
    expect(args[args.indexOf('-ar') + 1]).toBe('16000');
    expect(args[args.indexOf('-c:a') + 1]).toBe('aac');
    expect(args[args.length - 1]).toBe('audio.m4a');
  });
});

describe('extractAudioFromVideo', () => {
  it('rejects empty and oversized videos before spawning ffmpeg', async () => {
    await expect(extractAudioFromVideo(new Uint8Array(0))).rejects.toMatchObject({
      code: 'EMPTY_VIDEO',
    });
    await expect(
      extractAudioFromVideo(new Uint8Array(MAX_VIDEO_UPLOAD_BYTES + 1)),
    ).rejects.toMatchObject({ code: 'VIDEO_TOO_LARGE' });
  });

  it('reports FFMPEG_MISSING when the binary cannot be spawned', async () => {
    process.env.FFMPEG_PATH = 'mindloom-missing-ffmpeg-binary-for-test';
    await expect(extractAudioFromVideo(new Uint8Array([1, 2, 3]))).rejects.toBeInstanceOf(
      VideoExtractionError,
    );
    await expect(extractAudioFromVideo(new Uint8Array([1, 2, 3]))).rejects.toMatchObject({
      code: 'FFMPEG_MISSING',
    });
  });
});
