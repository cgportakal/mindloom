import { describe, expect, it } from 'vitest';
import {
  buildIdeaAttachmentView,
  groupAttachmentsByTimelineEntry,
  type IdeaAttachmentRow,
} from './attachments';

function row(overrides: Partial<IdeaAttachmentRow> = {}): IdeaAttachmentRow {
  return {
    id: 'att-1',
    timeline_entry_id: 'entry-1',
    bucket_id: 'visual-captures',
    storage_path: 'ws/node/photo.jpeg',
    mime_type: 'image/jpeg',
    file_size_bytes: 1024,
    duration_seconds: null,
    width_px: 800,
    height_px: 600,
    original_file_name: null,
    page_count: null,
    created_at: '2026-12-15T10:00:00.000Z',
    ...overrides,
  };
}

describe('buildIdeaAttachmentView', () => {
  it('derives kind, display name, extension and numeric duration', () => {
    const view = buildIdeaAttachmentView(
      row({
        bucket_id: 'audio-notes',
        storage_path: 'ws/node/voice.m4a',
        mime_type: 'audio/mp4',
        duration_seconds: 12.5,
      }),
      'https://signed.example/voice',
      'Ek',
    );

    expect(view.kind).toBe('audio');
    expect(view.displayName).toBe('voice.m4a');
    expect(view.extension).toBe('M4A');
    expect(view.duration_seconds).toBe(12.5);
    expect(view.url).toBe('https://signed.example/voice');
  });

  it('uses the provided fallback for unnamed attachments', () => {
    const view = buildIdeaAttachmentView(
      row({ original_file_name: '  ', storage_path: '' }),
      null,
      'Ek',
    );
    expect(view.displayName).toBe('Ek');
    expect(view.url).toBeNull();
  });
});

describe('groupAttachmentsByTimelineEntry', () => {
  it('groups linked attachments and keeps unlinked ones separately', () => {
    const first = buildIdeaAttachmentView(row({ id: 'a', timeline_entry_id: 'entry-1' }), null, 'Ek');
    const second = buildIdeaAttachmentView(row({ id: 'b', timeline_entry_id: 'entry-1' }), null, 'Ek');
    const orphan = buildIdeaAttachmentView(row({ id: 'c', timeline_entry_id: null }), null, 'Ek');

    const grouped = groupAttachmentsByTimelineEntry([first, second, orphan]);

    expect(grouped.byEntry.get('entry-1')?.map((item) => item.id)).toEqual(['a', 'b']);
    expect(grouped.unlinked.map((item) => item.id)).toEqual(['c']);
  });
});
