import { describe, expect, it } from 'vitest';
import { parseMediaLink } from './media-embed';

describe('parseMediaLink — YouTube', () => {
  it('accepts watch, short and shorts urls', () => {
    for (const [url, id] of [
      ['https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
      ['https://youtu.be/dQw4w9WgXcQ?t=42', 'dQw4w9WgXcQ'],
      ['https://m.youtube.com/shorts/abc123XYZ_-', 'abc123XYZ_-'],
      ['https://www.youtube.com/embed/dQw4w9WgXcQ', 'dQw4w9WgXcQ'],
    ] as const) {
      const result = parseMediaLink(url);
      expect(result.ok, url).toBe(true);
      if (result.ok) {
        expect(result.value.externalId).toBe(id);
        expect(result.value.embedUrl).toBe(`https://www.youtube-nocookie.com/embed/${id}`);
        expect(result.value.subtype).toBe('video');
      }
    }
  });

  it('rejects youtube urls without a usable id', () => {
    expect(parseMediaLink('https://www.youtube.com/watch?v=short').ok).toBe(false);
    expect(parseMediaLink('https://www.youtube.com/channel/UC123').ok).toBe(false);
  });
});

describe('parseMediaLink — Spotify', () => {
  it('maps music and podcast embeds', () => {
    const music = parseMediaLink('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT');
    expect(music.ok).toBe(true);
    if (music.ok) {
      expect(music.value.subtype).toBe('music');
      expect(music.value.embedUrl).toBe('https://open.spotify.com/embed/track/4cOdK2wGLETKBW3PvgPWqT');
    }

    const podcast = parseMediaLink('https://open.spotify.com/episode/512ojhOuo1ktJprKbVcKyQ');
    expect(podcast.ok).toBe(true);
    if (podcast.ok) {
      expect(podcast.value.subtype).toBe('podcast');
      expect(podcast.value.embedUrl).toContain('/embed/episode/');
    }
  });

  it('rejects unknown spotify types and ids', () => {
    expect(parseMediaLink('https://open.spotify.com/user/abc123').ok).toBe(false);
    expect(parseMediaLink('https://open.spotify.com/track/x').ok).toBe(false);
  });
});

describe('parseMediaLink — direct audio', () => {
  it('accepts audio files and derives a title', () => {
    const result = parseMediaLink('https://cdn.example.com/bolum-1.mp3');
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value.provider).toBe('audio');
      expect(result.value.subtype).toBe('podcast');
      expect(result.value.streamUrl).toBe('https://cdn.example.com/bolum-1.mp3');
      expect(result.value.title).toBe('bolum-1.mp3');
    }
  });
});

describe('parseMediaLink — validation', () => {
  it('rejects empty, malformed, credentialed and unsupported links', () => {
    expect(parseMediaLink('').ok).toBe(false);
    expect(parseMediaLink('not a url').ok).toBe(false);
    expect(parseMediaLink('ftp://example.com/a.mp3').ok).toBe(false);
    expect(parseMediaLink('https://user:pass@example.com/a.mp3').ok).toBe(false);
    expect(parseMediaLink('https://example.com/article').ok).toBe(false);
  });
});
