'use server';

import { revalidatePath } from 'next/cache';
import {
  quoteToIdeaTitle,
  validateHighlightInput,
  type HighlightActionState,
} from '../../lib/highlight';
import { createSupabaseServerClient } from '../../lib/supabase/server';

interface MediaContext {
  node_id: string;
  workspace_id: string;
}

const WRITE_ROLES = new Set(['owner', 'admin', 'editor']);

export async function createTextHighlight(
  _previousState: HighlightActionState,
  formData: FormData,
): Promise<HighlightActionState> {
  const validation = validateHighlightInput({
    mediaNodeId: formData.get('mediaNodeId'),
    quotedText: formData.get('quotedText'),
    annotation: formData.get('annotation'),
    targetIdeaId: formData.get('targetIdeaId'),
    charStart: formData.get('charStart'),
    charEnd: formData.get('charEnd'),
  });

  if (!validation.ok) {
    return { status: 'error', code: validation.code };
  }

  const { mediaNodeId, quotedText, annotation, targetIdeaId, charStart, charEnd } = validation.value;

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { data: mediaData } = await supabase
    .from('media_items')
    .select('node_id, workspace_id')
    .eq('node_id', mediaNodeId)
    .maybeSingle();

  if (!mediaData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const media = mediaData as MediaContext;

  const { data: membership } = await supabase
    .from('workspace_members')
    .select('role')
    .eq('workspace_id', media.workspace_id)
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
        workspace_id: media.workspace_id,
        created_by: user.id,
        client_mutation_id: crypto.randomUUID(),
        node_type: 'quick_thought',
        capture_source: 'web_studio',
        title: quoteToIdeaTitle(annotation, quotedText),
        current_content_md: annotation ? `> ${quotedText}\n\n${annotation}` : `> ${quotedText}`,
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
      .eq('workspace_id', media.workspace_id)
      .eq('created_by', user.id)
      .maybeSingle();

    if (!targetNode) {
      return { status: 'error', code: 'NOT_FOUND' };
    }
  }

  const { error: highlightError } = await supabase.from('media_highlights').insert({
    workspace_id: media.workspace_id,
    media_node_id: media.node_id,
    linked_idea_node_id: ideaId,
    created_by: user.id,
    highlight_kind: 'text_quote',
    quoted_text: quotedText,
    user_annotation: annotation || null,
    char_range_start: charStart,
    char_range_end: charEnd,
  });

  if (highlightError) {
    if (createdNode) {
      await supabase.from('mind_nodes').delete().eq('id', ideaId);
    }

    return { status: 'error', code: 'INSERT_FAILED' };
  }

  revalidatePath(`/reader/${mediaNodeId}`);
  revalidatePath(`/ideas/${ideaId}`);

  return { status: 'success', ideaId };
}
