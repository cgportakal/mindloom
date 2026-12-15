import { describe, expect, it } from 'vitest';
import {
  attachmentDisplayName,
  attachmentFileExtensionLabel,
  attachmentKindFor,
} from './media';

describe('attachmentKindFor', () => {
  it('classifies by MIME type first', () => {
    expect(
      attachmentKindFor({ bucketId: 'documents', mimeType: 'image/png' }),
    ).toBe('image');
    expect(
      attachmentKindFor({ bucketId: 'documents', mimeType: 'audio/mp4' }),
    ).toBe('audio');
    expect(
      attachmentKindFor({ bucketId: 'documents', mimeType: 'video/mp4' }),
    ).toBe('video');
    expect(
      attachmentKindFor({
        bucketId: 'visual-captures',
        mimeType: 'application/pdf',
      }),
    ).toBe('document');
  });

  it('falls back to known buckets', () => {
    expect(attachmentKindFor({ bucketId: 'audio-notes' })).toBe('audio');
    expect(attachmentKindFor({ bucketId: 'visual-captures' })).toBe('image');
    expect(attachmentKindFor({ bucketId: 'video-captures' })).toBe('video');
    expect(attachmentKindFor({ bucketId: 'documents' })).toBe('document');
    expect(attachmentKindFor({ bucketId: 'article-snapshots' })).toBe('document');
  });

  it('falls back to file extensions', () => {
    expect(
      attachmentKindFor({
        bucketId: 'unknown',
        mimeType: 'application/octet-stream',
        storagePath: 'ws/node/recording.m4a',
      }),
    ).toBe('audio');
    expect(
      attachmentKindFor({
        bucketId: 'unknown',
        originalFileName: 'clip.MP4',
      }),
    ).toBe('video');
    expect(
      attachmentKindFor({
        bucketId: 'unknown',
        originalFileName: 'notes.docx',
      }),
    ).toBe('document');
    expect(
      attachmentKindFor({
        bucketId: 'unknown',
        originalFileName: 'archive.zip',
      }),
    ).toBe('other');
  });
});

describe('attachmentDisplayName', () => {
  it('prefers the original file name and falls back to the storage basename', () => {
    expect(
      attachmentDisplayName(
        {
          originalFileName: ' sozlesme.pdf ',
          storagePath: 'ws/node/abc.pdf',
        },
        'Ek',
      ),
    ).toBe('sozlesme.pdf');

    expect(
      attachmentDisplayName(
        {
          originalFileName: null,
          storagePath: 'ws/node/abc.pdf',
        },
        'Ek',
      ),
    ).toBe('abc.pdf');

    expect(attachmentDisplayName({}, 'Ek')).toBe('Ek');
  });
});

describe('attachmentFileExtensionLabel', () => {
  it('returns an uppercase extension or null', () => {
    expect(attachmentFileExtensionLabel({ originalFileName: 'rapor.pdf' })).toBe('PDF');
    expect(attachmentFileExtensionLabel({ storagePath: 'ws/node/x.xlsx' })).toBe('XLSX');
    expect(attachmentFileExtensionLabel({ storagePath: 'ws/node/noext' })).toBeNull();
  });
});
