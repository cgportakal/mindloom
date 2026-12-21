import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { MAX_MEDIA_AUDIO_BYTES } from '@mindloom/ai';
import { MAX_VIDEO_UPLOAD_BYTES } from './video-upload';

export type VideoExtractionErrorCode =
  | 'EMPTY_VIDEO'
  | 'VIDEO_TOO_LARGE'
  | 'FFMPEG_MISSING'
  | 'AUDIO_EXTRACTION_FAILED'
  | 'EMPTY_AUDIO'
  | 'AUDIO_TOO_LARGE';

export class VideoExtractionError extends Error {
  readonly code: VideoExtractionErrorCode;

  constructor(code: VideoExtractionErrorCode) {
    super(code);
    this.name = 'VideoExtractionError';
    this.code = code;
  }
}

export function isVideoMimeType(mimeType: string | null | undefined): boolean {
  return (mimeType ?? '').trim().toLowerCase().startsWith('video/');
}

export function resolveFfmpegBinary(
  env: Record<string, string | undefined> = process.env,
  exists: (candidate: string) => boolean = existsSync,
  platform: NodeJS.Platform = process.platform,
): string {
  const explicit = env.FFMPEG_PATH?.trim();
  if (explicit) {
    return explicit;
  }

  if (platform === 'win32') {
    const localAppData = env.LOCALAPPDATA;
    if (localAppData) {
      const candidates = [
        path.win32.join(localAppData, 'Programs', 'ffmpeg', 'bin', 'ffmpeg.exe'),
        path.win32.join(localAppData, 'Microsoft', 'WinGet', 'Links', 'ffmpeg.exe'),
      ];
      for (const candidate of candidates) {
        if (exists(/*turbopackIgnore: true*/ candidate)) {
          return candidate;
        }
      }
    }
    return 'ffmpeg';
  }

  if (platform === 'darwin') {
    for (const candidate of ['/opt/homebrew/bin/ffmpeg', '/usr/local/bin/ffmpeg']) {
      if (exists(/*turbopackIgnore: true*/ candidate)) {
        return candidate;
      }
    }
  } else if (platform === 'linux' && exists('/usr/bin/ffmpeg')) {
    return '/usr/bin/ffmpeg';
  }

  return 'ffmpeg';
}

export function buildFfmpegAudioArgs(inputPath: string, outputPath: string): string[] {
  return [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-i',
    inputPath,
    '-vn',
    '-ac',
    '1',
    '-ar',
    '16000',
    '-c:a',
    'aac',
    '-b:a',
    '64k',
    '-movflags',
    '+faststart',
    outputPath,
  ];
}

export interface ExtractedVideoAudio {
  data: ArrayBuffer;
  mimeType: 'audio/mp4';
  fileName: 'audio.m4a';
  byteLength: number;
}

/**
 * Video baytlarından STT için tek kanallı 16 kHz AAC ses çıkarır. Çıktı
 * sağlayıcı sınırının altında tutulur; ffmpeg yerelde çalışır, içerik dışarı
 * gönderilmez. Mahremiyet kapısı çağıran worker tarafından önceden uygulanır.
 */
export async function extractAudioFromVideo(
  videoBytes: Uint8Array,
): Promise<ExtractedVideoAudio> {
  if (videoBytes.byteLength === 0) {
    throw new VideoExtractionError('EMPTY_VIDEO');
  }
  if (videoBytes.byteLength > MAX_VIDEO_UPLOAD_BYTES) {
    throw new VideoExtractionError('VIDEO_TOO_LARGE');
  }

  const directory = await mkdtemp(path.join(tmpdir(), 'mindloom-video-'));
  const inputPath = path.join(directory, 'input.video');
  const outputPath = path.join(directory, 'audio.m4a');

  try {
    await writeFile(inputPath, videoBytes);
    const binary = resolveFfmpegBinary();

    await new Promise<void>((resolve, reject) => {
      const child = spawn(
        /*turbopackIgnore: true*/ binary,
        buildFfmpegAudioArgs(inputPath, outputPath),
        { windowsHide: true },
      );

      const timer = setTimeout(() => {
        child.kill();
        reject(new VideoExtractionError('AUDIO_EXTRACTION_FAILED'));
      }, 120_000);

      child.on('error', (error) => {
        clearTimeout(timer);
        if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
          reject(new VideoExtractionError('FFMPEG_MISSING'));
          return;
        }
        reject(new VideoExtractionError('AUDIO_EXTRACTION_FAILED'));
      });

      child.on('close', (code) => {
        clearTimeout(timer);
        if (code !== 0) {
          reject(new VideoExtractionError('AUDIO_EXTRACTION_FAILED'));
          return;
        }
        resolve();
      });
    });

    let output: Buffer;
    try {
      output = await readFile(outputPath);
    } catch {
      throw new VideoExtractionError('AUDIO_EXTRACTION_FAILED');
    }

    if (output.byteLength === 0) {
      throw new VideoExtractionError('EMPTY_AUDIO');
    }
    if (output.byteLength > MAX_MEDIA_AUDIO_BYTES) {
      throw new VideoExtractionError('AUDIO_TOO_LARGE');
    }

    const copy = new Uint8Array(output.byteLength);
    copy.set(output);
    return {
      data: copy.buffer,
      mimeType: 'audio/mp4',
      fileName: 'audio.m4a',
      byteLength: copy.byteLength,
    };
  } finally {
    await rm(directory, { recursive: true, force: true }).catch(() => undefined);
  }
}
