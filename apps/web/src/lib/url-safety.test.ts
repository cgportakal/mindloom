import { describe, expect, it } from 'vitest';
import { isSafeEmbedUrl, isSafeHttpUrl } from './url-safety';

describe('isSafeHttpUrl', () => {
  it('accepts http and https URLs', () => {
    expect(isSafeHttpUrl('https://example.com/watch?v=1')).toBe(true);
    expect(isSafeHttpUrl('http://example.com/audio.mp3')).toBe(true);
  });

  it('rejects script, data and file schemes', () => {
    expect(isSafeHttpUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeHttpUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
    expect(isSafeHttpUrl('file:///etc/passwd')).toBe(false);
  });

  it('rejects credentials and invalid values', () => {
    expect(isSafeHttpUrl('https://user:pass@example.com')).toBe(false);
    expect(isSafeHttpUrl('not a url')).toBe(false);
    expect(isSafeHttpUrl('')).toBe(false);
    expect(isSafeHttpUrl(null)).toBe(false);
    expect(isSafeHttpUrl(42)).toBe(false);
  });
});

describe('isSafeEmbedUrl', () => {
  it('allows only explicit embed hosts', () => {
    expect(isSafeEmbedUrl('https://www.youtube-nocookie.com/embed/abc')).toBe(true);
    expect(isSafeEmbedUrl('https://www.youtube.com/embed/abc')).toBe(true);
    expect(isSafeEmbedUrl('https://open.spotify.com/embed/track/123')).toBe(true);
    expect(isSafeEmbedUrl('https://www.youtube-nocookie.com./embed/abc')).toBe(true);
  });

  it('rejects arbitrary hosts, schemes, credentials and invalid values', () => {
    expect(isSafeEmbedUrl('https://example.com/embed/abc')).toBe(false);
    expect(isSafeEmbedUrl('https://www.youtube-nocookie.com.evil.example/embed')).toBe(false);
    expect(isSafeEmbedUrl('http://open.spotify.com/embed/track/1')).toBe(false);
    expect(isSafeEmbedUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeEmbedUrl('https://user:pass@www.youtube.com/embed/abc')).toBe(false);
    expect(isSafeEmbedUrl(null)).toBe(false);
  });
});
