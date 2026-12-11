'use server';

import { revalidatePath } from 'next/cache';
import { validateDocumentInput, type DocumentActionState } from '../../../lib/document';
import { isUuid } from '../../../lib/ideas';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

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

  const { error } = await supabase.rpc('commit_node_version', {
    p_node_id: ideaId,
    p_title: validation.title,
    p_content_md: validation.content,
  });

  if (error) {
    if (error.message === 'NODE_NOT_FOUND') {
      return { status: 'error', code: 'NOT_FOUND' };
    }

    if (error.message === 'UNAUTHENTICATED') {
      return { status: 'error', code: 'UNAUTHENTICATED' };
    }

    return { status: 'error', code: 'UPDATE_FAILED' };
  }

  revalidatePath('/');
  revalidatePath(`/ideas/${ideaId}`);

  return { status: 'success' };
}
