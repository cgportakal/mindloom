import type { SupabaseClient } from '@supabase/supabase-js';
import type { QueuedCapture } from '../db/capture-queue';

interface CreatedNode {
  id: string;
}

export async function syncCapture(
  supabase: SupabaseClient,
  workspaceId: string,
  userId: string,
  capture: QueuedCapture,
): Promise<void> {
  const nodeRow = {
    workspace_id: workspaceId,
    created_by: userId,
    client_mutation_id: capture.clientMutationId,
    node_type: 'quick_thought',
    capture_source: capture.captureSource,
    title: '',
    current_content_md: capture.text,
  };

  const { data: upsertedNode, error: nodeError } = await supabase
    .from('mind_nodes')
    .upsert(nodeRow, {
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

  const { error: timelineError } = await supabase.from('timeline_entries').upsert(
    {
      workspace_id: workspaceId,
      node_id: node.id,
      created_by: userId,
      client_mutation_id: capture.clientMutationId,
      entry_type: 'text_note',
      body_md: capture.text,
      structured_payload: capture.capturedAt
        ? { captured_at: capture.capturedAt }
        : {},
    },
    {
      onConflict: 'node_id,client_mutation_id',
      ignoreDuplicates: true,
    },
  );

  if (timelineError) {
    throw timelineError;
  }
}
