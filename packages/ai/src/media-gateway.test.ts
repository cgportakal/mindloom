import { describe, expect, it, vi } from 'vitest';
import { mediaKindForMimeType, processMedia } from './media-gateway';
import { StubMediaProvider } from './providers/stub-media';
import type { MediaProvider } from './media-types';

function audio(bytes = 512): ArrayBuffer {
  return new ArrayBuffer(bytes);
}

function createProvider(overrides: Partial<MediaProvider> = {}): MediaProvider {
  return {
    id: 'fake-media',
    model: 'fake-media-v1',
    billingSource: 'platform_credit',
    async transcribe() {
      return { text: ' merhaba dünya ', language: 'tr' };
    },
    async ocr() {
      return { text: ' fatura tutarı 120 TL ', language: 'tr' };
    },
    ...overrides,
  };
}

describe('mediaKindForMimeType', () => {
  it('maps audio, video and image MIME types', () => {
    expect(mediaKindForMimeType('audio/mp4')).toBe('transcribe');
    expect(mediaKindForMimeType('AUDIO/MPEG')).toBe('transcribe');
    expect(mediaKindForMimeType('video/mp4')).toBe('transcribe');
    expect(mediaKindForMimeType('VIDEO/WEBM')).toBe('transcribe');
    expect(mediaKindForMimeType('image/jpeg')).toBe('ocr');
    expect(mediaKindForMimeType('application/pdf')).toBeNull();
  });
});

describe('processMedia', () => {
  it('blocks vault content before calling the provider', async () => {
    const provider = createProvider();
    const transcribe = vi.spyOn(provider, 'transcribe');

    await expect(
      processMedia(
        {
          kind: 'transcribe',
          data: audio(),
          mimeType: 'audio/mp4',
          locale: 'tr',
          privacy: { allowAiProcessing: true, isVault: true },
        },
        provider,
      ),
    ).rejects.toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');

    expect(transcribe).not.toHaveBeenCalled();
  });

  it('blocks opted-out content', async () => {
    await expect(
      processMedia(
        {
          kind: 'ocr',
          data: audio(),
          mimeType: 'image/png',
          locale: 'tr',
          privacy: { allowAiProcessing: false, isVault: false },
        },
        createProvider(),
      ),
    ).rejects.toThrow('AI_PROCESSING_BLOCKED_BY_PRIVACY');
  });

  it('transcribes audio and trims provider output', async () => {
    const result = await processMedia(
      {
        kind: 'transcribe',
        data: audio(1024),
        mimeType: 'audio/m4a',
        locale: 'tr',
        privacy: { allowAiProcessing: true, isVault: false },
      },
      createProvider(),
    );

    expect(result.text).toBe('merhaba dünya');
    expect(result.kind).toBe('transcribe');
    expect(result.byteLength).toBe(1024);
    expect(result.provider).toBe('fake-media');
  });

  it('runs OCR for images', async () => {
    const result = await processMedia(
      {
        kind: 'ocr',
        data: audio(256),
        mimeType: 'image/jpeg',
        locale: 'tr',
        privacy: { allowAiProcessing: true, isVault: false },
      },
      createProvider(),
    );

    expect(result.text).toBe('fatura tutarı 120 TL');
    expect(result.kind).toBe('ocr');
  });

  it('rejects mismatched kind and unsupported mime types', async () => {
    await expect(
      processMedia(
        {
          kind: 'transcribe',
          data: audio(),
          mimeType: 'image/png',
          locale: 'tr',
          privacy: { allowAiProcessing: true, isVault: false },
        },
        createProvider(),
      ),
    ).rejects.toThrow('MEDIA_KIND_MISMATCH');

    await expect(
      processMedia(
        {
          kind: 'ocr',
          data: audio(),
          mimeType: 'application/pdf',
          locale: 'tr',
          privacy: { allowAiProcessing: true, isVault: false },
        },
        createProvider(),
      ),
    ).rejects.toThrow('MEDIA_UNSUPPORTED_MIME');
  });

  it('rejects empty input and empty provider output', async () => {
    await expect(
      processMedia(
        {
          kind: 'transcribe',
          data: new ArrayBuffer(0),
          mimeType: 'audio/mp4',
          locale: 'tr',
          privacy: { allowAiProcessing: true, isVault: false },
        },
        createProvider(),
      ),
    ).rejects.toThrow('MEDIA_INPUT_EMPTY');

    await expect(
      processMedia(
        {
          kind: 'transcribe',
          data: audio(),
          mimeType: 'audio/mp4',
          locale: 'tr',
          privacy: { allowAiProcessing: true, isVault: false },
        },
        createProvider({
          async transcribe() {
            return { text: '   ', language: null };
          },
        }),
      ),
    ).rejects.toThrow('MEDIA_OUTPUT_EMPTY');
  });

  it('rejects oversized audio', async () => {
    await expect(
      processMedia(
        {
          kind: 'transcribe',
          data: new ArrayBuffer(25 * 1024 * 1024 + 1),
          mimeType: 'audio/mp4',
          locale: 'tr',
          privacy: { allowAiProcessing: true, isVault: false },
        },
        createProvider(),
      ),
    ).rejects.toThrow('MEDIA_INPUT_TOO_LARGE');
  });
});

describe('StubMediaProvider', () => {
  it('returns deterministic Turkish output', async () => {
    const provider = new StubMediaProvider();
    const first = await provider.transcribe({
      data: new ArrayBuffer(128),
      mimeType: 'audio/mp4',
      locale: 'tr',
    });
    const second = await provider.transcribe({
      data: new ArrayBuffer(128),
      mimeType: 'audio/mp4',
      locale: 'tr',
    });

    expect(first).toEqual(second);
    expect(first.text).toContain('Stub transkript');
    expect(first.text).toContain('128 bayt');
  });

  it('localizes English transcripts and OCR output', async () => {
    const provider = new StubMediaProvider();
    const transcript = await provider.transcribe({
      data: new ArrayBuffer(10),
      mimeType: 'audio/mpeg',
      locale: 'en',
    });
    const ocr = await provider.ocr({
      data: new ArrayBuffer(10),
      mimeType: 'image/png',
      locale: 'en',
    });

    expect(transcript.text).toContain('Stub transcript');
    expect(ocr.text).toContain('Stub OCR');
  });
});
