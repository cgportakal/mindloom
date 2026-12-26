import { describe, expect, it } from 'vitest';
import type { QueuedCapture } from '../db/capture-queue';
import { buildMindNodeRow, buildTimelineEntryRow } from './capture-rows';

function createCapture(overrides: Partial<QueuedCapture> = {}): QueuedCapture {
  return {
    clientMutationId: '11111111-1111-4111-8111-111111111111',
    userId: 'user-1',
    workspaceId: 'ws-1',
    text: 'Offline fikri',
    locale: 'tr',
    captureSource: 'mobile_quick',
    capturedAt: '2026-12-09T10:15:00.000Z',
    captureKind: 'text',
    mediaUri: null,
    mediaMimeType: null,
    mediaSizeBytes: null,
    mediaFileName: null,
    mediaDurationMs: null,
    mediaWidth: null,
    mediaHeight: null,
    status: 'pending',
    attemptCount: 0,
    nextRetryAt: 0,
    lastErrorCode: null,
    createdAt: 1_765_000_000_000,
    updatedAt: 1_765_000_000_000,
    syncedAt: null,
    ...overrides,
  };
}

describe('buildMindNodeRow', () => {
  it('maps the capture into an idempotent quick thought row', () => {
    const capture = createCapture();

    expect(buildMindNodeRow('ws-1', 'user-1', capture)).toEqual({
      workspace_id: 'ws-1',
      created_by: 'user-1',
      client_mutation_id: capture.clientMutationId,
      node_type: 'quick_thought',
      capture_source: 'mobile_quick',
      title: '',
      current_content_md: 'Offline fikri',
    });
  });

  it('preserves the capture source', () => {
    const capture = createCapture({ captureSource: 'web_studio' });

    expect(buildMindNodeRow('ws-1', 'user-1', capture).capture_source).toBe('web_studio');
  });
});

describe('buildTimelineEntryRow', () => {
  it('maps the capture into a text note row', () => {
    const capture = createCapture();

    expect(buildTimelineEntryRow('ws-1', 'user-1', 'node-1', capture)).toEqual({
      workspace_id: 'ws-1',
      node_id: 'node-1',
      created_by: 'user-1',
      client_mutation_id: capture.clientMutationId,
      entry_type: 'text_note',
      body_md: 'Offline fikri',
      structured_payload: { captured_at: '2026-12-09T10:15:00.000Z' },
    });
  });

  it('keeps an empty payload when the capture time is missing', () => {
    const capture = createCapture({ capturedAt: null });

    expect(buildTimelineEntryRow('ws-1', 'user-1', 'node-1', capture).structured_payload).toEqual(
      {},
    );
  });

  it('maps a voice capture to a voice memo entry', () => {
    const capture = createCapture({
      text: '',
      captureKind: 'voice',
      mediaUri: 'file:///voice.m4a',
      mediaMimeType: 'audio/mp4',
      mediaDurationMs: 4_200,
    });

    expect(buildTimelineEntryRow('ws-1', 'user-1', 'node-1', capture)).toMatchObject({
      entry_type: 'voice_memo',
      body_md: '',
      structured_payload: {
        captured_at: '2026-12-09T10:15:00.000Z',
        capture_kind: 'voice',
        media_mime_type: 'audio/mp4',
        media_duration_ms: 4_200,
      },
    });
  });

  it('maps a video capture to a video entry with duration and dimensions', () => {
    const capture = createCapture({
      text: '',
      captureKind: 'video',
      mediaUri: 'file:///clip.mp4',
      mediaMimeType: 'video/mp4',
      mediaDurationMs: 12_000,
      mediaWidth: 1280,
      mediaHeight: 720,
    });

    expect(buildTimelineEntryRow('ws-1', 'user-1', 'node-1', capture)).toMatchObject({
      entry_type: 'video_capture',
      body_md: '',
      structured_payload: {
        capture_kind: 'video',
        media_mime_type: 'video/mp4',
        media_duration_ms: 12_000,
        media_width: 1280,
        media_height: 720,
      },
    });
  });

  it('maps an image capture to an image entry with dimensions', () => {
    const capture = createCapture({
      text: 'Tabela',
      captureKind: 'image',
      mediaUri: 'file:///photo.jpg',
      mediaMimeType: 'image/jpeg',
      mediaWidth: 1080,
      mediaHeight: 1920,
    });

    expect(buildTimelineEntryRow('ws-1', 'user-1', 'node-1', capture)).toMatchObject({
      entry_type: 'image_capture',
      body_md: 'Tabela',
      structured_payload: {
        capture_kind: 'image',
        media_width: 1080,
        media_height: 1920,
      },
    });
  });
});
