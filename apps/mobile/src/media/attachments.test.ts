import { describe, expect, it } from 'vitest';
import {
  buildMobileAttachment,
  formatAttachmentBytes,
  formatAttachmentDuration,
  groupMobileAttachments,
  type MobileAttachmentRow,
} from './attachments';

function row(overrides: Partial<MobileAttachmentRow> = {}): MobileAttachmentRow {
  return {
    id: 'att-1',
    timeline_entry_id: 'entry-1',
    bucket_id: 'visual-captures',
    storage_path: 'ws/node/photo.jpeg',
    mime_type: 'image/jpeg',
    file_size_bytes: 2048,
    duration_seconds: null,
    width_px: 800,
    height_px: 600,
    original_file_name: null,
    page_count: null,
    created_at: '2026-12-15T10:00:00.000Z',
    ...overrides,
  };
}

describe('buildMobileAttachment', () => {
  it('maps DB rows into a view model with signed URL and kind', () => {
    const attachment = buildMobileAttachment(
      row({
        bucket_id: 'audio-notes',
        storage_path: 'ws/node/voice.m4a',
        mime_type: 'audio/mp4',
        duration_seconds: 33,
      }),
      'https://signed.example/voice',
      'Ek',
    );

    expect(attachment).toMatchObject({
      kind: 'audio',
      displayName: 'voice.m4a',
      extension: 'M4A',
      durationSeconds: 33,
      signedUrl: 'https://signed.example/voice',
    });
  });

  it('uses the fallback name for unnamed rows', () => {
    const attachment = buildMobileAttachment(
      row({ original_file_name: ' ', storage_path: '' }),
      null,
      'Ek',
    );
    expect(attachment.displayName).toBe('Ek');
    expect(attachment.signedUrl).toBeNull();
  });
});

describe('groupMobileAttachments', () => {
  it('groups attachments by timeline entry and keeps unlinked ones', () => {
    const a = buildMobileAttachment(row({ id: 'a' }), null, 'Ek');
    const b = buildMobileAttachment(row({ id: 'b', timeline_entry_id: null }), null, 'Ek');
    const grouped = groupMobileAttachments([a, b]);

    expect(grouped.byEntry.get('entry-1')?.map((item) => item.id)).toEqual(['a']);
    expect(grouped.unlinked.map((item) => item.id)).toEqual(['b']);
  });
});

describe('attachment metadata formatting', () => {
  it('formats bytes and durations', () => {
    expect(formatAttachmentBytes(null)).toBeNull();
    expect(formatAttachmentBytes(512)).toBe('512 B');
    expect(formatAttachmentBytes(2048)).toBe('2 KB');
    expect(formatAttachmentBytes(2.5 * 1024 * 1024)).toBe('2.5 MB');
    expect(formatAttachmentDuration(33.4)).toBe('0:33');
    expect(formatAttachmentDuration(125)).toBe('2:05');
    expect(formatAttachmentDuration(null)).toBeNull();
  });
});
