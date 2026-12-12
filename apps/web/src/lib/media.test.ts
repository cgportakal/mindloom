import { describe, expect, it } from 'vitest';
import { formatDurationSeconds, formatFileSize, mediaKindForBucket } from './media';

describe('mediaKindForBucket', () => {
  it('maps the audio bucket', () => {
    expect(mediaKindForBucket('audio-notes')).toBe('audio');
  });

  it('maps the visual bucket', () => {
    expect(mediaKindForBucket('visual-captures')).toBe('image');
  });

  it('returns other for unknown buckets', () => {
    expect(mediaKindForBucket('exports')).toBe('other');
  });
});

describe('formatFileSize', () => {
  it('handles missing sizes', () => {
    expect(formatFileSize(null)).toBe('—');
    expect(formatFileSize(undefined)).toBe('—');
    expect(formatFileSize(-1)).toBe('—');
  });

  it('formats bytes, kilobytes and megabytes', () => {
    expect(formatFileSize(512)).toBe('512 B');
    expect(formatFileSize(2048)).toBe('2 KB');
    expect(formatFileSize(538333)).toBe('526 KB');
    expect(formatFileSize(2.5 * 1024 * 1024)).toBe('2.5 MB');
  });
});

describe('formatDurationSeconds', () => {
  it('returns null for missing durations', () => {
    expect(formatDurationSeconds(null)).toBeNull();
    expect(formatDurationSeconds(undefined)).toBeNull();
  });

  it('formats minutes and seconds', () => {
    expect(formatDurationSeconds(0)).toBe('0:00');
    expect(formatDurationSeconds(33.32)).toBe('0:33');
    expect(formatDurationSeconds(125)).toBe('2:05');
  });
});
