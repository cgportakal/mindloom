import type { QueuedCapture } from '../db/capture-queue';

export interface MindNodeInsertRow {
  workspace_id: string;
  created_by: string;
  client_mutation_id: string;
  node_type: 'quick_thought';
  capture_source: QueuedCapture['captureSource'];
  title: string;
  current_content_md: string;
}

export interface TimelineEntryInsertRow {
  workspace_id: string;
  node_id: string;
  created_by: string;
  client_mutation_id: string;
  entry_type: 'text_note';
  body_md: string;
  structured_payload: { captured_at?: string };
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
  return {
    workspace_id: workspaceId,
    node_id: nodeId,
    created_by: userId,
    client_mutation_id: capture.clientMutationId,
    entry_type: 'text_note',
    body_md: capture.text,
    structured_payload: capture.capturedAt
      ? { captured_at: capture.capturedAt }
      : {},
  };
}
