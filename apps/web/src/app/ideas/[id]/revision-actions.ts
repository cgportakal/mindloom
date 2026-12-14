'use server';

import { revalidatePath } from 'next/cache';
import { isUuid } from '../../../lib/ideas';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

const MAX_REVISION_LENGTH = 50_000;

export type RevisionActionState =
  | { status: 'idle' }
  | { status: 'success' }
  | { status: 'error'; code: 'INVALID_REQUEST' | 'EMPTY_REVISION' | 'REVISION_TOO_LONG' | 'UNAUTHENTICATED' | 'NOT_FOUND' | 'SAVE_FAILED' };

export async function addTimelineRevisionAction(
  _previousState: RevisionActionState,
  formData: FormData,
): Promise<RevisionActionState> {
  const ideaId = formData.get('ideaId');
  const entryId = formData.get('entryId');
  const rawText = formData.get('text');

  if (
    typeof ideaId !== 'string' ||
    typeof entryId !== 'string' ||
    !isUuid(ideaId) ||
    !isUuid(entryId)
  ) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  if (typeof rawText !== 'string') {
    return { status: 'error', code: 'EMPTY_REVISION' };
  }

  const correctedText = rawText.trim();
  if (!correctedText) {
    return { status: 'error', code: 'EMPTY_REVISION' };
  }
  if (correctedText.length > MAX_REVISION_LENGTH) {
    return { status: 'error', code: 'REVISION_TOO_LONG' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { data: entry, error: entryError } = await supabase
    .from('timeline_entries')
    .select('id, node_id, workspace_id')
    .eq('id', entryId)
    .eq('node_id', ideaId)
    .maybeSingle();

  if (entryError || !entry) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const { error } = await supabase.from('timeline_entry_revisions').insert({
    workspace_id: entry.workspace_id,
    node_id: entry.node_id,
    timeline_entry_id: entry.id,
    created_by: user.id,
    corrected_text: correctedText,
  });

  if (error) {
    return { status: 'error', code: 'SAVE_FAILED' };
  }

  revalidatePath(`/ideas/${ideaId}`);
  revalidatePath('/');

  return { status: 'success' };
}
