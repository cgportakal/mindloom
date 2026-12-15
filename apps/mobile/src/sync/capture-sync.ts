import { File } from 'expo-file-system';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { QueuedCapture } from '../db/capture-queue';
import { buildMindNodeRow, buildTimelineEntryRow } from './capture-rows';
import {
  bucketForKind,
  buildStoragePath,
  documentMimeFor,
  extensionForMime,
  normalizeExtension,
} from './media';

interface CreatedNode {
  id: string;
}

interface CreatedTimelineEntry {
  id: string;
}

function defaultMimeType(capture: QueuedCapture): string {
  if (capture.captureKind === 'voice') return 'audio/mp4';
  if (capture.captureKind === 'image') return 'image/jpeg';
  if (capture.captureKind === 'video') return 'video/mp4';
  if (capture.captureKind === 'document') {
    return documentMimeFor(capture.mediaFileName);
  }
  return 'application/octet-stream';
}

async function uploadCaptureMedia(
  supabase: SupabaseClient,
  workspaceId: string,
  userId: string,
  nodeId: string,
  timelineEntryId: string,
  capture: QueuedCapture,
): Promise<void> {
  if (capture.captureKind === 'text') {
    return;
  }

  const bucket = bucketForKind(capture.captureKind);
  if (!bucket) {
    return;
  }

  if (!capture.mediaUri) {
    throw new Error('MEDIA_URI_MISSING');
  }

  const file = new File(capture.mediaUri);
  if (!file.exists) {
    throw new Error('MEDIA_FILE_MISSING');
  }

  const fileExtension =
    normalizeExtension(file.extension) || extensionForMime(capture.mediaMimeType) || '.bin';
  const storagePath = buildStoragePath({
    workspaceId,
    nodeId,
    clientMutationId: capture.clientMutationId,
    extension: fileExtension,
  });
  const mimeType = capture.mediaMimeType ?? defaultMimeType(capture);
  const body = await file.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from(bucket)
    .upload(storagePath, body, { contentType: mimeType, upsert: true });

  if (uploadError) {
    throw uploadError;
  }

  const fileSize = file.size > 0 ? file.size : body.byteLength;

  const { error: attachmentError } = await supabase.from('attachments').upsert(
    {
      workspace_id: workspaceId,
      node_id: nodeId,
      timeline_entry_id: timelineEntryId,
      uploaded_by: userId,
      bucket_id: bucket,
      storage_path: storagePath,
      mime_type: mimeType,
      original_file_name: capture.mediaFileName ?? null,
      file_size_bytes: fileSize,
      duration_seconds:
        capture.mediaDurationMs === null ? null : capture.mediaDurationMs / 1000,
      width_px: capture.mediaWidth,
      height_px: capture.mediaHeight,
    },
    { onConflict: 'bucket_id,storage_path' },
  );

  if (attachmentError) {
    throw attachmentError;
  }
}

export async function syncCapture(
  supabase: SupabaseClient,
  workspaceId: string,
  userId: string,
  capture: QueuedCapture,
): Promise<void> {
  const { data: upsertedNode, error: nodeError } = await supabase
    .from('mind_nodes')
    .upsert(buildMindNodeRow(workspaceId, userId, capture), {
      onConflict: 'workspace_id,client_mutation_id',
      ignoreDuplicates: true,
    })
    .select('id')
    .maybeSingle();

  if (nodeError) {
    throw nodeError;
  }

  let node: CreatedNode | null = upsertedNode ?? null;

  if (!node) {
    const { data: existingNode, error: existingNodeError } = await supabase
      .from('mind_nodes')
      .select('id')
      .eq('workspace_id', workspaceId)
      .eq('client_mutation_id', capture.clientMutationId)
      .maybeSingle();

    if (existingNodeError) {
      throw existingNodeError;
    }

    if (!existingNode) {
      throw new Error('NODE_LOOKUP_FAILED');
    }

    node = existingNode;
  }

  const timelineRow = buildTimelineEntryRow(workspaceId, userId, node.id, capture);
  const { data: upsertedTimeline, error: timelineError } = await supabase
    .from('timeline_entries')
    .upsert(timelineRow, {
      onConflict: 'node_id,client_mutation_id',
      ignoreDuplicates: true,
    })
    .select('id')
    .maybeSingle();

  if (timelineError) {
    throw timelineError;
  }

  let timeline: CreatedTimelineEntry | null = upsertedTimeline ?? null;

  if (!timeline) {
    const { data: existingTimeline, error: existingTimelineError } = await supabase
      .from('timeline_entries')
      .select('id')
      .eq('node_id', node.id)
      .eq('client_mutation_id', capture.clientMutationId)
      .maybeSingle();

    if (existingTimelineError) {
      throw existingTimelineError;
    }

    if (!existingTimeline) {
      throw new Error('TIMELINE_LOOKUP_FAILED');
    }

    timeline = existingTimeline;
  }

  await uploadCaptureMedia(supabase, workspaceId, userId, node.id, timeline.id, capture);
}
