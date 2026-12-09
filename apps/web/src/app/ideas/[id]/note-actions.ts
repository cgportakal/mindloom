'use server';

import { revalidatePath } from 'next/cache';
import { isUuid } from '../../../lib/ideas';
import { validateNoteText, type NoteActionState } from '../../../lib/note';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

interface IdeaWorkspace {
  id: string;
  workspace_id: string;
}

export async function addIdeaNote(
  _previousState: NoteActionState,
  formData: FormData,
): Promise<NoteActionState> {
  const ideaId = formData.get('ideaId');
  const rawText = formData.get('text');

  if (typeof ideaId !== 'string' || !isUuid(ideaId)) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const validation = validateNoteText(rawText);
  if (!validation.ok) {
    return { status: 'error', code: validation.code };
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
    .select('id, workspace_id')
    .eq('id', ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const node = nodeData as IdeaWorkspace;
  const { error } = await supabase.from('timeline_entries').insert({
    workspace_id: node.workspace_id,
    node_id: node.id,
    created_by: user.id,
    client_mutation_id: crypto.randomUUID(),
    entry_type: 'text_note',
    body_md: validation.text,
  });

  if (error) {
    return { status: 'error', code: 'INSERT_FAILED' };
  }

  revalidatePath(`/ideas/${ideaId}`);

  return { status: 'success' };
}
