import type { SupabaseClient } from '@supabase/supabase-js';
import type { QueuedCapture } from '../db/capture-queue';
import { buildMindNodeRow, buildTimelineEntryRow } from './capture-rows';

interface CreatedNode {
  id: string;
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

  const { error: timelineError } = await supabase.from('timeline_entries').upsert(
    buildTimelineEntryRow(workspaceId, userId, node.id, capture),
    {
      onConflict: 'node_id,client_mutation_id',
      ignoreDuplicates: true,
    },
  );

  if (timelineError) {
    throw timelineError;
  }
}
