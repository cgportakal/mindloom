'use server';

import { revalidatePath } from 'next/cache';
import { validateDocumentInput, type DocumentActionState } from '../../../lib/document';
import { isUuid } from '../../../lib/ideas';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

interface IdeaRow {
  id: string;
}

export async function updateIdeaDocument(
  _previousState: DocumentActionState,
  formData: FormData,
): Promise<DocumentActionState> {
  const ideaId = formData.get('ideaId');

  if (typeof ideaId !== 'string' || !isUuid(ideaId)) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const validation = validateDocumentInput(formData.get('title'), formData.get('content'));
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
    .select('id')
    .eq('id', ideaId)
    .eq('created_by', user.id)
    .maybeSingle();

  if (!nodeData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const node = nodeData as IdeaRow;
  const { error } = await supabase
    .from('mind_nodes')
    .update({ title: validation.title, current_content_md: validation.content })
    .eq('id', node.id)
    .eq('created_by', user.id);

  if (error) {
    return { status: 'error', code: 'UPDATE_FAILED' };
  }

  revalidatePath('/');
  revalidatePath(`/ideas/${ideaId}`);

  return { status: 'success' };
}
