import { describe, expect, it } from 'vitest';
import {
  bucketForKind,
  buildStoragePath,
  documentMimeFor,
  extensionForMime,
  normalizeExtension,
  timelineEntryTypeForKind,
} from './media';

describe('media helpers', () => {
  it('maps capture kinds to buckets and timeline types', () => {
    expect(bucketForKind('text')).toBeNull();
    expect(bucketForKind('voice')).toBe('audio-notes');
    expect(bucketForKind('image')).toBe('visual-captures');
    expect(bucketForKind('video')).toBe('video-captures');
    expect(bucketForKind('document')).toBe('documents');
    expect(timelineEntryTypeForKind('text')).toBe('text_note');
    expect(timelineEntryTypeForKind('voice')).toBe('voice_memo');
    expect(timelineEntryTypeForKind('image')).toBe('image_capture');
    expect(timelineEntryTypeForKind('video')).toBe('video_capture');
    expect(timelineEntryTypeForKind('document')).toBe('document_capture');
  });

  it('maps common mime types to extensions', () => {
    expect(extensionForMime('audio/mp4')).toBe('.m4a');
    expect(extensionForMime('image/jpeg')).toBe('.jpg');
    expect(extensionForMime('IMAGE/PNG')).toBe('.png');
    expect(extensionForMime('video/mp4')).toBe('.mp4');
    expect(extensionForMime('video/quicktime')).toBe('.mov');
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

  it('derives document mime types from file names', () => {
    expect(documentMimeFor('rapor.PDF')).toBe('application/pdf');
    expect(documentMimeFor('tablo.xlsx')).toBe(
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    expect(documentMimeFor('eski.doc')).toBe('application/msword');
    expect(documentMimeFor('bilinmeyen.bin')).toBe('application/pdf');
    expect(documentMimeFor(null, 'application/octet-stream')).toBe(
      'application/octet-stream',
    );
  });
});
