export type MediaKind = 'audio' | 'image' | 'other';

const AUDIO_BUCKETS = new Set(['audio-notes']);
const IMAGE_BUCKETS = new Set(['visual-captures']);

export function mediaKindForBucket(bucketId: string): MediaKind {
  if (AUDIO_BUCKETS.has(bucketId)) {
    return 'audio';
  }

  if (IMAGE_BUCKETS.has(bucketId)) {
    return 'image';
  }

  return 'other';
}

export function formatFileSize(bytes: number | null | undefined): string {
  if (bytes === null || bytes === undefined || !Number.isFinite(bytes) || bytes < 0) {
    return '—';
  }

  if (bytes < 1024) {
    return `${Math.round(bytes)} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatDurationSeconds(seconds: number | null | undefined): string | null {
  if (seconds === null || seconds === undefined || !Number.isFinite(seconds) || seconds < 0) {
    return null;
  }

  const total = Math.round(seconds);
  const minutes = Math.floor(total / 60);
  const rest = total % 60;

  return `${minutes}:${String(rest).padStart(2, '0')}`;
}
