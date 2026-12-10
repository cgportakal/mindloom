import type { QueuedCapture } from '../db/capture-queue';
import { timelineEntryTypeForKind, type TimelineEntryType } from './media';

export interface MindNodeInsertRow {
  workspace_id: string;
  created_by: string;
  client_mutation_id: string;
  node_type: 'quick_thought';
  capture_source: QueuedCapture['captureSource'];
  title: string;
  current_content_md: string;
}

export interface TimelineStructuredPayload {
  captured_at?: string;
  capture_kind?: QueuedCapture['captureKind'];
  media_mime_type?: string;
  media_duration_ms?: number;
  media_width?: number;
  media_height?: number;
}

export interface TimelineEntryInsertRow {
  workspace_id: string;
  node_id: string;
  created_by: string;
  client_mutation_id: string;
  entry_type: TimelineEntryType;
  body_md: string;
  structured_payload: TimelineStructuredPayload;
}

export function buildMindNodeRow(
  workspaceId: string,
  userId: string,
  capture: QueuedCapture,
): MindNodeInsertRow {
  return {
    workspace_id: workspaceId,
    created_by: userId,
    client_mutation_id: capture.clientMutationId,
    node_type: 'quick_thought',
    capture_source: capture.captureSource,
    title: '',
    current_content_md: capture.text,
  };
}

export function buildTimelineEntryRow(
  workspaceId: string,
  userId: string,
  nodeId: string,
  capture: QueuedCapture,
): TimelineEntryInsertRow {
  const structured_payload: TimelineStructuredPayload = {};

  if (capture.capturedAt) {
    structured_payload.captured_at = capture.capturedAt;
  }

  if (capture.captureKind !== 'text') {
    structured_payload.capture_kind = capture.captureKind;

    if (capture.mediaMimeType) {
      structured_payload.media_mime_type = capture.mediaMimeType;
    }
    if (capture.mediaDurationMs !== null) {
      structured_payload.media_duration_ms = capture.mediaDurationMs;
    }
    if (capture.mediaWidth !== null) {
      structured_payload.media_width = capture.mediaWidth;
    }
    if (capture.mediaHeight !== null) {
      structured_payload.media_height = capture.mediaHeight;
    }
  }

  return {
    workspace_id: workspaceId,
    node_id: nodeId,
    created_by: userId,
    client_mutation_id: capture.clientMutationId,
    entry_type: timelineEntryTypeForKind(capture.captureKind),
    body_md: capture.text,
    structured_payload,
  };
}
