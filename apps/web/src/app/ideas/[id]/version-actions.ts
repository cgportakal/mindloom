'use server';

import { revalidatePath } from 'next/cache';
import { isUuid } from '../../../lib/ideas';
import { createSupabaseServerClient } from '../../../lib/supabase/server';

export interface VersionActionState {
  status: 'idle' | 'success' | 'error';
  code?: 'INVALID_REQUEST' | 'UNAUTHENTICATED' | 'NOT_FOUND' | 'RESTORE_FAILED';
}

function isVersionActionStateCode(message: string): boolean {
  return message === 'VERSION_NOT_FOUND' || message === 'NODE_NOT_FOUND';
}

export async function rollbackIdeaVersion(
  _previousState: VersionActionState,
  formData: FormData,
): Promise<VersionActionState> {
  const ideaId = formData.get('ideaId');
  const versionId = formData.get('versionId');

  if (
    typeof ideaId !== 'string' ||
    !isUuid(ideaId) ||
    typeof versionId !== 'string' ||
    !isUuid(versionId)
  ) {
    return { status: 'error', code: 'INVALID_REQUEST' };
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { status: 'error', code: 'UNAUTHENTICATED' };
  }

  const { data: versionData } = await supabase
    .from('node_versions')
    .select('id, node_id')
    .eq('id', versionId)
    .eq('node_id', ideaId)
    .maybeSingle();

  if (!versionData) {
    return { status: 'error', code: 'NOT_FOUND' };
  }

  const { error } = await supabase.rpc('rollback_node_version', {
    p_version_id: versionId,
  });

  if (error) {
    return {
      status: 'error',
      code: isVersionActionStateCode(error.message) ? 'NOT_FOUND' : 'RESTORE_FAILED',
    };
  }

  revalidatePath('/');
  revalidatePath(`/ideas/${ideaId}`);

  return { status: 'success' };
}
