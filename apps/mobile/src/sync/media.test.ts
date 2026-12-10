import { describe, expect, it } from 'vitest';
import {
  bucketForKind,
  buildStoragePath,
  extensionForMime,
  normalizeExtension,
  timelineEntryTypeForKind,
} from './media';

describe('media helpers', () => {
  it('maps capture kinds to buckets and timeline types', () => {
    expect(bucketForKind('text')).toBeNull();
    expect(bucketForKind('voice')).toBe('audio-notes');
    expect(bucketForKind('image')).toBe('visual-captures');
    expect(timelineEntryTypeForKind('text')).toBe('text_note');
    expect(timelineEntryTypeForKind('voice')).toBe('voice_memo');
    expect(timelineEntryTypeForKind('image')).toBe('image_capture');
  });

  it('maps common mime types to extensions', () => {
    expect(extensionForMime('audio/mp4')).toBe('.m4a');
    expect(extensionForMime('image/jpeg')).toBe('.jpg');
    expect(extensionForMime('IMAGE/PNG')).toBe('.png');
    expect(extensionForMime('application/octet-stream')).toBe('');
    expect(extensionForMime(null)).toBe('');
  });

  it('normalizes extensions', () => {
    expect(normalizeExtension('m4a')).toBe('.m4a');
    expect(normalizeExtension('.M4A')).toBe('.m4a');
    expect(normalizeExtension('')).toBe('');
  });

  it('builds the documented storage path', () => {
    expect(
      buildStoragePath({
        workspaceId: 'ws-1',
        nodeId: 'node-1',
        clientMutationId: 'mutation-1',
        extension: '.m4a',
      }),
    ).toBe('ws-1/node-1/mutation-1.m4a');
  });
});
