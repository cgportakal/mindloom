'use server';

import { revalidatePath } from 'next/cache';
import {
  anchorNoteToIdeaTitle,
  validateAnchorInput,
  type AnchorActionState,
} from '../../lib/media-anchor';
import { createSupabaseServerClient } from '../../lib/supabase/server';

interface AttachmentContext {
  id: string;
  node_id: string;
  workspace_id: string;
  bucket_id: string;
}

const WRITE_ROLES = new Set(['owner', 'admin', 'editor']);

export async function createAttachmentAnchor(
  _previousState: AnchorActionState,
  formData: FormData,
): Promise<AnchorActionState> {
  const validation = validateAnchorInput({
    attachmentId: formData.get('attachmentId'),
    timestampSeconds: formData.get('timestampSeconds'),
    note: formData.get('note'),
    targetIdeaId: formData.get('targetIdeaId'),
  });

  if (!validation.ok) {
    return { status: 'error', code: validation.code };
  }

  const { attachmentId, timestampSeconds, note, targetIdeaId } = validation.value;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { data: attachmentData } = await supabase
    .from('attachments')
    .select('id, node_id, workspace_id, bucket_id')
    .eq('id', attachmentId)
    .maybeSingle();

  if (!attachmentData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const attachment = attachmentData as AttachmentContext;

  const { data: membership } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', attachment.workspace_id)
    .eq('user_id', user.id)
    .maybeSingle();

  if (!membership || !WRITE_ROLES.has((membership as { role: string }).role)) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  let ideaId = targetIdeaId;
  let createdNode = false;

  if (!ideaId) {
    const { data: insertedNode, error: nodeError } = await supabase
      .from('mind_nodes')
      .insert({
        workspace_id: attachment.workspace_id,
        created_by: user.id,
        client_mutation_id: crypto.randomUUID(),
        node_type: 'quick_thought',
        capture_source: 'media_timestamp',
        title: anchorNoteToIdeaTitle(note),
        current_content_md: note,
      })
      .select('id')
      .single();

    if (nodeError || !insertedNode) {
      return { status: 'error', code: 'INSERT_FAILED' };
    }

    ideaId = (insertedNode as { id: string }).id;
    createdNode = true;
  } else {
    const { data: targetNode } = await supabase
      .from('mind_nodes')
      .select('id')
      .eq('id', ideaId)
      .eq('workspace_id', attachment.workspace_id)
      .eq('created_by', user.id)
      .maybeSingle();

    if (!targetNode) {
      return { status: 'error', code: 'NOT_FOUND' };
    }
  }

  const { error: anchorError } = await supabase.from('attachment_highlights').insert({
    workspace_id: attachment.workspace_id,
    attachment_id: attachment.id,
    linked_idea_node_id: ideaId,
    created_by: user.id,
    timestamp_seconds: timestampSeconds,
    note_md: note,
  });

  if (anchorError) {
    if (createdNode) {
      await supabase.from('mind_nodes').delete().eq('id', ideaId);
    }

    return { status: 'error', code: 'INSERT_FAILED' };
  }

  revalidatePath('/media');
  revalidatePath(`/ideas/${ideaId}`);

  return { status: 'success', ideaId };
}
