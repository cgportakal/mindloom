'use server';

import { revalidatePath } from 'next/cache';
import { isUuid } from '../../../lib/ideas';
import { validateStageChange, type StageActionState } from '../../../lib/stage-change';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

interface StageNode {
  id: string;
  stage: string;
  workspace_id: string;
}

export async function updateIdeaStage(
  _previousState: StageActionState,
  formData: FormData,
): Promise<StageActionState> {
  const ideaId = formData.get('ideaId');
  const rawStage = formData.get('stage');

  if (typeof ideaId !== 'string' || !isUuid(ideaId) || typeof rawStage !== 'string') {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { data: nodeData } = await supabase
    .from('mind_nodes')
    .select('id, stage, workspace_id')
    .eq('id', ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const node = nodeData as StageNode;
  const validation = validateStageChange(rawStage, node.stage);

  if (!validation.ok) {
    return { status: 'error', code: validation.code };
  }

  const { error: updateError } = await supabase
    .from('mind_nodes')
    .update({ stage: validation.stage })
    .eq('id', ideaId)
    .eq('created_by', user.id);

  if (updateError) {
    return { status: 'error', code: 'UPDATE_FAILED' };
  }

  await supabase.from('timeline_entries').insert({
    workspace_id: node.workspace_id,
    node_id: ideaId,
    created_by: user.id,
    entry_type: 'stage_change',
    body_md: '',
    structured_payload: { from_stage: node.stage, to_stage: validation.stage },
  });

  revalidatePath('/');
  revalidatePath(`/ideas/${ideaId}`);

  return { status: 'success', stage: validation.stage };
}
