import { describe, expect, it } from 'vitest';
import {
  MAX_TTS_CHUNK_LENGTH,
  pickVoice,
  plainTextFromMarkdown,
  progressPercentForChunk,
  resumeChunkIndex,
  splitIntoChunks,
  ttsLanguageFor,
} from './tts';

describe('plainTextFromMarkdown', () => {
  it('strips markdown syntax and links', () => {
    const text = plainTextFromMarkdown(
      '## Başlık\n\n**Kalın** metin ve [bağlantı](https://example.com).\n\n- madde\n\n> alıntı',
    );

    expect(text).not.toContain('#');
    expect(text).not.toContain('**');
    expect(text).toContain('bağlantı');
    expect(text).not.toContain('https://example.com');
    expect(text).toContain('madde');
  });
});

describe('splitIntoChunks', () => {
  it('keeps short sentences together and respects the limit', () => {
    const chunks = splitIntoChunks(
      'Birinci cümle. İkinci cümle! Üçüncü cümle? ' + 'Uzun kelime '.repeat(60),
    );

    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(MAX_TTS_CHUNK_LENGTH);
      expect(chunk.trim()).toBe(chunk);
    }
  });

  it('splits very long sentences on word boundaries', () => {
    const chunks = splitIntoChunks('kelime '.repeat(120), 80);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) {
      expect(chunk.length).toBeLessThanOrEqual(80);
      expect(chunk.endsWith(' ')).toBe(false);
    }
  });

  it('returns an empty list for blank text', () => {
    expect(splitIntoChunks('   ')).toEqual([]);
  });
});

describe('resumeChunkIndex', () => {
  it('accepts valid indexes and rejects out of range values', () => {
    expect(resumeChunkIndex(3, 10)).toBe(3);
    expect(resumeChunkIndex(10, 10)).toBe(0);
    expect(resumeChunkIndex(-1, 10)).toBe(0);
    expect(resumeChunkIndex(1.5, 10)).toBe(0);
    expect(resumeChunkIndex(null, 10)).toBe(0);
  });
});

describe('progressPercentForChunk', () => {
  it('maps chunk indexes to percentages', () => {
    expect(progressPercentForChunk(0, 4)).toBe(25);
    expect(progressPercentForChunk(3, 4)).toBe(100);
    expect(progressPercentForChunk(0, 0)).toBe(0);
  });
});

describe('ttsLanguageFor', () => {
  it('maps locales to speech locales', () => {
    expect(ttsLanguageFor('tr')).toBe('tr-TR');
    expect(ttsLanguageFor('en')).toBe('en-US');
  });
});

describe('pickVoice', () => {
  it('prefers a default matching voice', () => {
    const voices = [
      { lang: 'en-US', default: false, name: 'A' },
      { lang: 'tr-TR', default: true, name: 'B' },
      { lang: 'tr-TR', default: false, name: 'C' },
    ];

    expect(pickVoice(voices, 'tr-TR')?.name).toBe('B');
    expect(pickVoice(voices, 'de-DE')).toBeNull();
  });
});
